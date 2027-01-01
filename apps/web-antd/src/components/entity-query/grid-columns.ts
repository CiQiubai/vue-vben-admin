import type { ColumnSetting } from './filter-expression';

import type { QueryField, QuerySchema } from '#/api';

import { $t } from '@vben/locales';

export interface BuildEntityGridColumnsOptions {
  hasAction?: boolean;
  selectionMode?: 'checkbox' | 'radio';
}

export function buildFieldFormatter(field: QueryField) {
  switch (field.type) {
    case 'boolean': {
      return ({ cellValue }: any) =>
        cellValue ? $t('page.entityQuery.yes') : $t('page.entityQuery.no');
    }
    case 'date': {
      return ({ cellValue }: any) =>
        cellValue ? String(cellValue).slice(0, 10) : '';
    }
    case 'dateTime': {
      return ({ cellValue }: any) =>
        cellValue ? String(cellValue).replace('T', ' ').slice(0, 19) : '';
    }
    case 'enum': {
      const labels = new Map(
        (field.options ?? []).map((option) => [option.value, option.label]),
      );
      return ({ cellValue }: any) => labels.get(cellValue) ?? cellValue;
    }
    default: {
      return undefined;
    }
  }
}

export function resolveFieldColumnWidth(field: QueryField) {
  switch (field.type) {
    case 'boolean': {
      return 100;
    }
    case 'dateTime':
    case 'list': {
      return 180;
    }
    case 'number': {
      return 120;
    }
    default: {
      return 160;
    }
  }
}

export function buildEntityGridColumns(
  querySchema: QuerySchema,
  settings: ColumnSetting[],
  options: BuildEntityGridColumnsOptions = {},
) {
  const fieldMap = new Map(
    querySchema.fields.map((field) => [field.key, field] as const),
  );

  const columns: any[] = [];

  if (options.selectionMode) {
    columns.push({
      align: 'center',
      fixed: 'left',
      type: options.selectionMode,
      width: 48,
    });
  }

  for (const setting of settings) {
    const field = fieldMap.get(setting.key);
    if (!field) {
      continue;
    }

    columns.push({
      align: setting.align ?? undefined,
      field: field.key,
      fixed: setting.fixed ?? undefined,
      formatter: buildFieldFormatter(field),
      minWidth: resolveFieldColumnWidth(field),
      slots: field.type === 'list' ? { default: 'list' } : undefined,
      sortable: field.sortable,
      title: field.label,
      visible: setting.visible,
    });
  }

  if (options.hasAction) {
    columns.push({
      align: 'center',
      fixed: 'right',
      slots: { default: 'action' },
      title: $t('page.system.action'),
      width: 160,
    });
  }

  return columns;
}
