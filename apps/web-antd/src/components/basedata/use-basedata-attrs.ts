import type { ComputedRef, Ref } from 'vue';

import type { DropdownColumnDescriptor } from './basedata-helpers';
import type { BaseDataCommonProps } from './types';

import type { QueryRow } from '#/api';

import { computed, useAttrs } from 'vue';

export interface DropdownOptionItem {
  id: string;
  label: string;
  row: QueryRow;
  secondary: string;
}

/**
 * BaseData 与 MultiBaseData 共用的表单 attrs 透传、尺寸样式与下拉项预计算。
 */
export function useBaseDataControl(
  props: Pick<BaseDataCommonProps, 'disabled' | 'readonly' | 'size'>,
  options: {
    compactPadding?: boolean;
    dropdownColumns: ComputedRef<DropdownColumnDescriptor[]>;
    formatRow: (row: QueryRow) => string;
    options: Ref<QueryRow[]>;
    rowIdOf: (row: QueryRow) => string;
  },
) {
  const attrs = useAttrs();

  const isInteractive = computed(() => !props.disabled && !props.readonly);

  const isInvalid = computed(
    () =>
      attrs['aria-invalid'] === 'true' ||
      attrs['aria-invalid'] === true ||
      attrs.status === 'error',
  );

  const inputId = computed(() =>
    typeof attrs.id === 'string' ? attrs.id : undefined,
  );
  const inputName = computed(() =>
    typeof attrs.name === 'string' ? attrs.name : undefined,
  );
  const ariaDescribedBy = computed(() =>
    typeof attrs['aria-describedby'] === 'string'
      ? attrs['aria-describedby']
      : undefined,
  );
  const ariaInvalidAttr = computed(() => attrs['aria-invalid'] as any);
  const wrapperStyle = computed(() => attrs.style as any);

  const sizeClass = computed(() => {
    if (options.compactPadding) {
      switch (props.size) {
        case 'large': {
          return 'min-h-[40px] px-2.5 py-1 text-base';
        }
        case 'small': {
          return 'min-h-[24px] px-1.5 py-0 text-xs';
        }
        default: {
          return 'min-h-[32px] px-2 py-0.5 text-sm';
        }
      }
    }

    switch (props.size) {
      case 'large': {
        return 'min-h-[40px] px-3 py-1.5 text-base';
      }
      case 'small': {
        return 'min-h-[24px] px-2 py-0 text-xs';
      }
      default: {
        return 'min-h-[32px] px-2.5 py-0.5 text-sm';
      }
    }
  });

  const optionItems = computed<DropdownOptionItem[]>(() => {
    const secondaryCols = options.dropdownColumns.value.slice(1);
    return options.options.value.map((row) => {
      let secondary = '';
      if (secondaryCols.length > 0) {
        const parts: string[] = [];
        for (const column of secondaryCols) {
          const val = row[column.key];
          if (val !== undefined && val !== null) {
            const text = String(val).trim();
            if (text) {
              parts.push(text);
            }
          }
        }
        secondary = parts.join(' · ');
      }

      return {
        id: options.rowIdOf(row),
        label: options.formatRow(row),
        row,
        secondary,
      };
    });
  });

  return {
    ariaDescribedBy,
    ariaInvalidAttr,
    attrs,
    inputId,
    inputName,
    isInteractive,
    isInvalid,
    optionItems,
    sizeClass,
    wrapperStyle,
  };
}
