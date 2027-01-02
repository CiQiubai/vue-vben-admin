import type {
  BaseDataCommonProps,
  BaseDataDisplayFormat,
  BaseDataFormatContext,
} from './types';

import type {
  BasedataOptionsParams,
  BasedataSchema,
  QueryField,
  QueryFilter,
  QueryParams,
  QueryRow,
} from '#/api';

import {
  clearBasedataSchemaCache,
  getBasedataSchemaApi,
  normalizeId,
  normalizeIds,
  resolveBasedataApi,
} from '#/api';
import { mergeFilters } from '#/components/entity-query/query-params';

/** 对齐后端 QueryValueConverter.MaxListItems */
export const MAX_HYDRATE_CHUNK_SIZE = 200;

const LABEL_FIELD_CANDIDATES = ['name', 'title', 'nickName', 'label'];
const CODE_FIELD_CANDIDATES = ['code', 'number', 'expression', 'userName'];

export const loadBaseDataSchema = getBasedataSchemaApi;
export const clearBaseDataSchemaCache = clearBasedataSchemaCache;
export const normalizeSingleId = normalizeId;
export const normalizeIdList = normalizeIds;

function isLightweightSchemaField(field: QueryField): boolean {
  return !field.parentKey && field.type !== 'list';
}

export function resolveBaseDataFields(
  schema: BasedataSchema | undefined,
  options: Pick<
    BaseDataCommonProps,
    'codeField' | 'displayFormat' | 'labelField' | 'valueField'
  > = {},
): BaseDataFormatContext {
  const valueField = options.valueField || schema?.keyField || 'id';
  const fieldKeys = new Set(schema?.fields.map((field) => field.key));

  let labelField = options.labelField;
  if (!labelField) {
    const schemaNameField =
      schema?.nameField && fieldKeys.has(schema.nameField)
        ? schema.nameField
        : undefined;
    labelField =
      schemaNameField ??
      LABEL_FIELD_CANDIDATES.find((key) => fieldKeys.has(key)) ??
      schema?.defaultColumns.find((key) => key !== valueField) ??
      schema?.fields.find((field) => !field.isKey)?.key ??
      valueField;
  }

  let codeField = options.codeField;
  if (!codeField && options.displayFormat === 'code-name') {
    const schemaCodeField =
      schema?.codeField &&
      fieldKeys.has(schema.codeField) &&
      schema.codeField !== labelField
        ? schema.codeField
        : undefined;
    codeField =
      schemaCodeField ??
      CODE_FIELD_CANDIDATES.find(
        (key) => fieldKeys.has(key) && key !== labelField,
      );
  }

  return {
    codeField,
    labelField,
    valueField,
  };
}

function toDisplayString(value: unknown): string {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value).trim();
  }

  return '';
}

export function formatBaseDataLabel(
  row: QueryRow,
  context: BaseDataFormatContext,
  displayFormat: BaseDataDisplayFormat = 'name',
): string {
  if (typeof displayFormat === 'function') {
    const formatted = displayFormat(row, context);
    if (formatted) {
      return formatted;
    }
  }

  const label = toDisplayString(row[context.labelField]);
  const code = context.codeField ? toDisplayString(row[context.codeField]) : '';
  const fallbackId = toDisplayString(row[context.valueField]);

  if (displayFormat === 'code-name') {
    if (code && label && code !== label) {
      return `${code} ${label}`;
    }

    return label || code || fallbackId;
  }

  return label || code || fallbackId;
}

export interface DropdownColumnDescriptor {
  key: string;
  label: string;
}

export function resolveDropdownColumns(
  schema: BasedataSchema | undefined,
  context: BaseDataFormatContext,
  dropdownColumns?: string[],
): DropdownColumnDescriptor[] {
  const fieldMap = new Map(
    schema?.fields.map((field) => [field.key, field] as const),
  );

  const keys: string[] = [];
  const pushKey = (key?: string) => {
    if (!key || keys.includes(key)) {
      return;
    }
    keys.push(key);
  };

  if (dropdownColumns && dropdownColumns.length > 0) {
    for (const key of dropdownColumns) {
      pushKey(key);
    }
  } else {
    pushKey(context.labelField);
    if (context.codeField) {
      pushKey(context.codeField);
    } else if (schema?.codeField && fieldMap.has(schema.codeField)) {
      pushKey(schema.codeField);
    }

    // 仅在实体未提供编码元数据时，从默认列补充一个轻量标量列（避开集合与计算列）。
    if (keys.length < 2 && !schema?.codeField && schema?.defaultColumns) {
      for (const key of schema.defaultColumns) {
        if (keys.length >= 2) {
          break;
        }
        const field = fieldMap.get(key);
        if (
          key !== context.valueField &&
          field &&
          isLightweightSchemaField(field) &&
          (field.filterable || field.sortable)
        ) {
          pushKey(key);
        }
      }
    }
  }

  return keys.map((key) => ({
    key,
    label: fieldMap.get(key)?.label ?? key,
  }));
}

function filterLightweightFields(
  schema: BasedataSchema | undefined,
  candidates: (string | undefined)[],
): string[] {
  const fieldMap = schema
    ? new Map(schema.fields.map((field) => [field.key, field] as const))
    : undefined;
  const keyField = schema?.keyField || 'id';

  const result: string[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    const key = candidate?.trim();
    if (!key || seen.has(key)) {
      continue;
    }

    if (fieldMap && key !== keyField) {
      const field = fieldMap.get(key);
      if (!field || !isLightweightSchemaField(field)) {
        continue;
      }
    }

    seen.add(key);
    result.push(key);
  }

  return result;
}

/** 计算下拉查询所需的精简字段集合。 */
export function resolveDropdownQueryFields(
  schema: BasedataSchema | undefined,
  context: BaseDataFormatContext,
  dropdownColumns: DropdownColumnDescriptor[],
): string[] {
  return filterLightweightFields(schema, [
    context.valueField,
    context.labelField,
    context.codeField,
    ...dropdownColumns.map((column) => column.key),
  ]);
}

/** 计算 ID 批量回显反查所需的精简字段集合。 */
export function resolveHydrateFields(
  schema: BasedataSchema | undefined,
  context: BaseDataFormatContext,
  explicitDropdownColumns?: string[],
): string[] {
  return filterLightweightFields(schema, [
    context.valueField,
    context.labelField,
    context.codeField,
    ...(explicitDropdownColumns ?? []),
  ]);
}

/** 计算 F7 弹窗当前查询所需列：当前可见列 ∪ { valueField, labelField, codeField }。 */
export function resolveModalQueryColumns(
  schema: BasedataSchema | undefined,
  context: BaseDataFormatContext,
  visibleColumns: string[],
): string[] {
  const fieldKeys = schema
    ? new Set(schema.fields.map((field) => field.key))
    : undefined;
  const keyField = schema?.keyField || 'id';

  const result: string[] = [];
  const seen = new Set<string>();
  for (const candidate of [
    ...visibleColumns,
    context.valueField,
    context.labelField,
    context.codeField,
  ]) {
    const key = candidate?.trim();
    if (!key || seen.has(key)) {
      continue;
    }

    if (fieldKeys && key !== keyField && !fieldKeys.has(key)) {
      continue;
    }

    seen.add(key);
    result.push(key);
  }

  return result;
}

export function getRowId(row: QueryRow, valueField: string): string {
  return normalizeId(row[valueField]) ?? '';
}

export function buildDropdownQueryParams(options: {
  fields?: string[];
  filters?: QueryFilter[];
  keyword?: string;
  pageSize?: number;
  sorts?: QueryParams['sorts'];
}): BasedataOptionsParams {
  const params: BasedataOptionsParams = {
    page: 1,
    pageSize: options.pageSize ?? 10,
  };

  const keyword = options.keyword?.trim();
  if (keyword) {
    params.keyword = keyword;
  }

  const filters = mergeFilters(options.filters ?? []);
  if (filters.length > 0) {
    params.filters = filters;
  }

  if (options.sorts && options.sorts.length > 0) {
    params.sorts = options.sorts;
  }

  if (options.fields && options.fields.length > 0) {
    const fields = [
      ...new Set(options.fields.map((item) => item.trim()).filter(Boolean)),
    ];
    if (fields.length > 0) {
      params.fields = fields;
    }
  }

  return params;
}

/**
 * 批量反查缓存中缺失的 ID 对应精简记录。
 * 按 200 条分批请求专用 /basedata/{entity}/resolve 接口，且不叠加外部业务 filters，保证历史已选数据正常显示。
 */
export async function hydrateBaseDataRecords(
  entity: string,
  ids: string[],
  cache: Map<string, QueryRow>,
  valueField: string,
  fields?: string[],
): Promise<Map<string, QueryRow>> {
  const missing = normalizeIds(ids).filter((id) => !cache.has(id));
  if (!entity || missing.length === 0) {
    return cache;
  }

  const chunks: string[][] = [];
  for (let i = 0; i < missing.length; i += MAX_HYDRATE_CHUNK_SIZE) {
    chunks.push(missing.slice(i, i + MAX_HYDRATE_CHUNK_SIZE));
  }

  const normalizedFields =
    fields && fields.length > 0
      ? [...new Set(fields.map((item) => item.trim()).filter(Boolean))]
      : undefined;

  const pages = await Promise.all(
    chunks.map((chunk) =>
      resolveBasedataApi(entity, {
        ...(normalizedFields && normalizedFields.length > 0
          ? { fields: normalizedFields }
          : {}),
        ids: chunk,
        valueField,
      }),
    ),
  );

  for (const rows of pages) {
    for (const row of rows) {
      const id = getRowId(row, valueField);
      if (id) {
        cache.set(id, row);
      }
    }
  }

  return cache;
}
