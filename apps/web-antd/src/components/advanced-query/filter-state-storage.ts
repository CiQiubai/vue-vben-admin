import type {
  AdvancedFilterState,
  BatchDraft,
  ColumnSetting,
  ConditionRow,
  SortSetting,
} from './filter-expression';

import type { QueryOperatorName, QuerySchema } from '#/api';

import {
  createConditionRow,
  createDefaultFilterState,
  MAX_SORT_FIELDS,
} from './filter-expression';

const STORAGE_PREFIX = 'vben:advanced-query:';

interface ReadableStorage {
  getItem: (key: string) => null | string;
}

interface WritableStorage {
  setItem: (key: string, value: string) => void;
}

/** 浏览器禁用存储时访问 sessionStorage 会抛错，统一按不可用处理。 */
function defaultStorage(): Storage | undefined {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
}

/** 按实体隔离高级过滤状态，避免不同列表互相覆盖。 */
export function filterStateStorageKey(entity: string): string {
  return `${STORAGE_PREFIX}${entity}`;
}

/** 读取已应用的过滤状态，并与当前 schema 对齐；存储不可用时回退默认值。 */
export function loadFilterState(
  entity: string,
  schema: QuerySchema,
  storage: ReadableStorage | undefined = defaultStorage(),
): AdvancedFilterState {
  if (!storage) {
    return createDefaultFilterState(schema);
  }

  try {
    const raw = storage.getItem(filterStateStorageKey(entity));
    if (!raw) {
      return createDefaultFilterState(schema);
    }

    return restoreFilterState(schema, JSON.parse(raw));
  } catch {
    return createDefaultFilterState(schema);
  }
}

/** 保存已应用的过滤状态；隐私模式或配额不足时静默失败。 */
export function saveFilterState(
  entity: string,
  state: AdvancedFilterState,
  storage: undefined | WritableStorage = defaultStorage(),
): void {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(filterStateStorageKey(entity), JSON.stringify(state));
  } catch {
    // 存储失败不应影响列表查询。
  }
}

/** 把持久化状态与当前 schema 合并，丢弃已被移除的字段。 */
export function restoreFilterState(
  schema: QuerySchema,
  stored: unknown,
): AdvancedFilterState {
  const defaults = createDefaultFilterState(schema);
  if (!isRecord(stored)) {
    return defaults;
  }

  const fieldKeys = new Set(schema.fields.map((field) => field.key));

  return {
    batch: restoreBatch(stored.batch, fieldKeys, defaults.batch),
    columns: restoreColumns(stored.columns, fieldKeys, defaults.columns),
    rows: restoreRows(stored.rows, fieldKeys),
    sorts: restoreSorts(stored.sorts, fieldKeys),
  };
}

function restoreColumns(
  value: unknown,
  fieldKeys: Set<string>,
  defaults: ColumnSetting[],
): ColumnSetting[] {
  if (!Array.isArray(value)) {
    return defaults;
  }

  const seen = new Set<string>();
  const columns: ColumnSetting[] = [];

  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.key !== 'string' ||
      !fieldKeys.has(item.key) ||
      seen.has(item.key)
    ) {
      continue;
    }

    seen.add(item.key);
    columns.push({
      align:
        item.align === 'center' ||
        item.align === 'left' ||
        item.align === 'right'
          ? item.align
          : null,
      fixed:
        item.fixed === 'left' || item.fixed === 'right' ? item.fixed : null,
      key: item.key,
      visible: Boolean(item.visible),
    });
  }

  // 配置新增的字段按默认可见性补在末尾。
  for (const column of defaults) {
    if (!seen.has(column.key)) {
      columns.push({ ...column });
    }
  }

  return columns;
}

function restoreRows(value: unknown, fieldKeys: Set<string>): ConditionRow[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is Record<string, any> => isRecord(item))
    .filter(
      (item) =>
        typeof item.field !== 'string' ||
        item.field.length === 0 ||
        fieldKeys.has(item.field),
    )
    .map((item) => ({
      field: typeof item.field === 'string' ? item.field : undefined,
      id: typeof item.id === 'string' ? item.id : createConditionRow().id,
      leftParen: toNonNegativeInteger(item.leftParen),
      logic: item.logic === 'or' ? 'or' : 'and',
      operator:
        typeof item.operator === 'string'
          ? (item.operator as QueryOperatorName)
          : undefined,
      options: Array.isArray(item.options) ? item.options : undefined,
      rightParen: toNonNegativeInteger(item.rightParen),
      value: item.value,
    }));
}

function restoreBatch(
  value: unknown,
  fieldKeys: Set<string>,
  defaults: BatchDraft,
): BatchDraft {
  if (
    !isRecord(value) ||
    !Array.isArray(value.fields) ||
    !Array.isArray(value.rows)
  ) {
    return defaults;
  }

  const fields = value.fields.filter(
    (key): key is string => typeof key === 'string' && fieldKeys.has(key),
  );

  if (fields.length === 0) {
    return defaults;
  }

  const connectors = fields
    .slice(0, -1)
    .map((_, index) =>
      Array.isArray(value.connectors) && value.connectors[index] === 'or'
        ? 'or'
        : 'and',
    );

  return {
    connectors,
    fields,
    mode: value.mode === 'row' ? 'row' : 'column',
    rows: value.rows
      .filter((row): row is unknown[] => Array.isArray(row))
      .map((row) => row.slice(0, fields.length)),
  };
}

function restoreSorts(value: unknown, fieldKeys: Set<string>): SortSetting[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const sorts: SortSetting[] = [];

  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.field !== 'string' ||
      !fieldKeys.has(item.field) ||
      seen.has(item.field)
    ) {
      continue;
    }

    seen.add(item.field);
    sorts.push({ desc: Boolean(item.desc), field: item.field });

    if (sorts.length >= MAX_SORT_FIELDS) {
      break;
    }
  }

  return sorts;
}

function toNonNegativeInteger(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
    ? value
    : 0;
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null;
}
