import type {
  QueryField,
  QueryFieldOption,
  QueryFilter,
  QueryOperatorName,
  QuerySchema,
  QuerySort,
} from '#/api';

import {
  mergeFilters,
  operatorNeedsValue,
  resolveDefaultColumns,
} from './query-params';

export const MAX_SORT_FIELDS = 3;
export const MAX_BATCH_FIELDS = 5;

export interface ConditionRow {
  field?: string;
  id: string;
  operator?: QueryOperatorName;
  options?: QueryFieldOption[];
  value?: any;
}

export interface BatchDraft {
  fields: string[];
  /** 每行与 fields 对齐的值。 */
  rows: any[][];
}

export interface ColumnSetting {
  align: 'center' | 'left' | 'right' | null;
  fixed: 'left' | 'right' | null;
  key: string;
  visible: boolean;
}

export interface SortSetting {
  desc: boolean;
  field: string;
}

export interface EntityFilterState {
  batch: BatchDraft;
  columns: ColumnSetting[];
  rows: ConditionRow[];
  sorts: SortSetting[];
}

let rowSequence = 0;

export function createConditionRow(
  overrides: Partial<ConditionRow> = {},
): ConditionRow {
  return {
    id: `condition-row-${++rowSequence}`,
    ...overrides,
  };
}

export function createBatchDraft(fields: QueryField[] = []): BatchDraft {
  const keys = fields.slice(0, 2).map((field) => field.key);
  return {
    fields: keys,
    rows: [],
  };
}

export function createColumnSettings(schema: QuerySchema): ColumnSetting[] {
  const defaultColumns = resolveDefaultColumns(schema);
  const defaults = new Set(defaultColumns);
  const order = new Map(
    defaultColumns.map((key, index) => [key, index] as const),
  );

  return schema.fields
    .toSorted(
      (left, right) =>
        (order.get(left.key) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(right.key) ?? Number.MAX_SAFE_INTEGER),
    )
    .map((field) => ({
      align: null,
      fixed: null,
      key: field.key,
      visible: defaults.has(field.key),
    }));
}

export function createSortSettings(schema: QuerySchema): SortSetting[] {
  return (schema.defaultSort ?? [])
    .filter((sort: QuerySort) => sort.field !== schema.keyField)
    .slice(0, MAX_SORT_FIELDS)
    .map((sort: QuerySort) => ({ desc: sort.desc, field: sort.field }));
}

export function createDefaultFilterState(
  schema?: QuerySchema,
): EntityFilterState {
  if (!schema) {
    return {
      batch: createBatchDraft(),
      columns: [],
      rows: [],
      sorts: [],
    };
  }

  return {
    batch: createBatchDraft(schema.fields.filter((field) => field.filterable)),
    columns: createColumnSettings(schema),
    rows: [],
    sorts: createSortSettings(schema),
  };
}

export function cloneFilterState(state: EntityFilterState): EntityFilterState {
  return {
    batch: {
      fields: [...state.batch.fields],
      rows: state.batch.rows.map((row) => [...row]),
    },
    columns: state.columns.map((column) => ({ ...column })),
    rows: state.rows.map((row) => ({
      ...row,
      options: row.options ? [...row.options] : undefined,
      value: Array.isArray(row.value) ? [...row.value] : row.value,
    })),
    sorts: state.sorts.map((sort) => ({ ...sort })),
  };
}

function buildConditionFilter(row: ConditionRow): QueryFilter | undefined {
  if (!row.field || !row.operator) {
    return undefined;
  }

  return mergeFilters([
    { field: row.field, operator: row.operator, value: row.value },
  ])[0];
}

function defaultOperatorOf(field?: QueryField): QueryOperatorName {
  const operators = field?.operators ?? [];
  if (operators.includes('equals')) {
    return 'equals';
  }

  return operators.find((operator) => operatorNeedsValue(operator)) ?? 'equals';
}

function buildEqualsFilter(
  fieldKey: string,
  value: unknown,
  fieldMap: Map<string, QueryField>,
): QueryFilter | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const field = fieldMap.get(fieldKey);
  return {
    field: fieldKey,
    operator: defaultOperatorOf(field),
    value,
  };
}

/** 通用条件按平铺列表提交，全部按 AND 组合。 */
export function conditionRowsToFilters(rows: ConditionRow[]): QueryFilter[] {
  return mergeFilters(
    rows
      .map((row) => buildConditionFilter(row))
      .filter((filter): filter is QueryFilter => filter !== undefined),
  );
}

/** 列/行组合草稿中的每个非空单元格都转换为平铺等值条件。 */
export function batchDraftToFilters(
  batch: BatchDraft,
  fields: QueryField[],
): QueryFilter[] {
  const keys = batch.fields.filter(Boolean);
  if (keys.length === 0) {
    return [];
  }

  const fieldMap = new Map(fields.map((field) => [field.key, field] as const));
  const filters: QueryFilter[] = [];
  for (const row of batch.rows) {
    keys.forEach((key, index) => {
      const filter = buildEqualsFilter(key, row[index], fieldMap);
      if (filter) {
        filters.push(filter);
      }
    });
  }

  return mergeFilters(filters);
}

export function buildEntityFilters(
  rows: ConditionRow[],
  batch: BatchDraft,
  fields: QueryField[],
): QueryFilter[] {
  return mergeFilters(
    conditionRowsToFilters(rows),
    batchDraftToFilters(batch, fields),
  );
}

export function countFilterConditions(filters?: QueryFilter[]): number {
  return filters?.length ?? 0;
}
