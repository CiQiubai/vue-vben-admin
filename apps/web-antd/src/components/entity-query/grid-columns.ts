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

export interface GridColumnSnapshot {
  align?: null | string;
  field?: string;
  fixed?: null | string;
  visible?: boolean;
}

/** 计算列表查询实际需要向后端请求的列：当前可见列 ∪ { keyField } ∪ requiredColumns。 */
export function resolveGridQueryColumns(
  querySchema: Pick<QuerySchema, 'fields' | 'keyField'>,
  settings: ColumnSetting[],
  requiredColumns?: string[],
): string[] {
  const validFields = new Set(querySchema.fields.map((field) => field.key));
  const keyField = querySchema.keyField || 'id';

  const result: string[] = [];
  const seen = new Set<string>();
  const push = (candidate?: string) => {
    const key = candidate?.trim();
    if (!key || seen.has(key)) {
      return;
    }

    if (key !== keyField && !validFields.has(key)) {
      return;
    }

    seen.add(key);
    result.push(key);
  };

  for (const setting of settings) {
    if (setting.visible) {
      push(setting.key);
    }
  }

  push(keyField);
  for (const required of requiredColumns ?? []) {
    push(required);
  }

  return result;
}

function normalizeColumnAlign(align: unknown): ColumnSetting['align'] {
  return align === 'center' || align === 'left' || align === 'right'
    ? align
    : null;
}

function normalizeColumnFixed(fixed: unknown): ColumnSetting['fixed'] {
  return fixed === 'left' || fixed === 'right' ? fixed : null;
}

/** 将 VxeTable 自定义列弹窗中的顺序、可见性、冻结与对齐状态同步回 ColumnSetting[]。 */
export function syncColumnsFromGrid(
  currentSettings: ColumnSetting[],
  gridColumns: GridColumnSnapshot[],
): ColumnSetting[] {
  const currentMap = new Map(
    currentSettings.map((item) => [item.key, item] as const),
  );
  const next: ColumnSetting[] = [];
  const seen = new Set<string>();

  for (const column of gridColumns) {
    const key = column.field;
    if (!key || seen.has(key)) {
      continue;
    }

    const previous = currentMap.get(key);
    if (!previous) {
      continue;
    }

    seen.add(key);
    next.push({
      align:
        column.align === undefined
          ? previous.align
          : normalizeColumnAlign(column.align),
      fixed:
        column.fixed === undefined
          ? previous.fixed
          : normalizeColumnFixed(column.fixed),
      key,
      visible: column.visible === undefined ? previous.visible : column.visible,
    });
  }

  for (const item of currentSettings) {
    if (!seen.has(item.key)) {
      next.push({ ...item });
    }
  }

  return next;
}
