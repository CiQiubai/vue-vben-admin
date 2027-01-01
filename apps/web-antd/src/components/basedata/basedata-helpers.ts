import type {
  BaseDataCommonProps,
  BaseDataDisplayFormat,
  BaseDataFormatContext,
} from './types';

import type { QueryFilter, QueryParams, QueryRow, QuerySchema } from '#/api';

import { currentLanguage, getQuerySchemaApi, queryEntityApi } from '#/api';

/** 对齐后端 QueryValueConverter.MaxListItems */
export const MAX_HYDRATE_CHUNK_SIZE = 200;

const LABEL_FIELD_CANDIDATES = ['name', 'title', 'nickName', 'label'];
const CODE_FIELD_CANDIDATES = ['code', 'number', 'expression', 'userName'];

const schemaCache = new Map<string, Promise<QuerySchema>>();

function schemaCacheKey(entity: string): string {
  return `${currentLanguage()}::${entity}`;
}

/**
 * 加载并按当前语言缓存实体查询 schema；请求失败时剔除缓存以允许重试。
 */
export function loadBaseDataSchema(entity: string): Promise<QuerySchema> {
  const key = schemaCacheKey(entity);
  const cached = schemaCache.get(key);
  if (cached) {
    return cached;
  }

  const pending = getQuerySchemaApi(entity).catch((error) => {
    schemaCache.delete(key);
    throw error;
  });
  schemaCache.set(key, pending);
  return pending;
}

/**
 * 清理指定实体或全部实体的 schema 缓存（供列表配置更新及测试使用）。
 */
export function clearBaseDataSchemaCache(entity?: string) {
  if (!entity) {
    schemaCache.clear();
    return;
  }

  const suffix = `::${entity}`;
  for (const key of schemaCache.keys()) {
    if (key.endsWith(suffix)) {
      schemaCache.delete(key);
    }
  }
}

export function normalizeSingleId(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : undefined;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  return undefined;
}

export function normalizeIdList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    const normalized = normalizeSingleId(item);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }
  return result;
}

export function resolveBaseDataFields(
  schema: QuerySchema | undefined,
  options: Pick<
    BaseDataCommonProps,
    'codeField' | 'displayFormat' | 'labelField' | 'valueField'
  > = {},
): BaseDataFormatContext {
  const valueField = options.valueField || schema?.keyField || 'id';
  const fieldKeys = new Set(schema?.fields.map((field) => field.key));

  let labelField = options.labelField;
  if (!labelField) {
    labelField =
      LABEL_FIELD_CANDIDATES.find((key) => fieldKeys.has(key)) ??
      schema?.defaultColumns.find((key) => key !== valueField) ??
      schema?.fields.find((field) => !field.isKey)?.key ??
      valueField;
  }

  let codeField = options.codeField;
  if (!codeField && options.displayFormat === 'code-name') {
    codeField = CODE_FIELD_CANDIDATES.find(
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
  schema: QuerySchema | undefined,
  context: BaseDataFormatContext,
  dropdownColumns?: string[],
): DropdownColumnDescriptor[] {
  const fieldMap = new Map(
    schema?.fields.map((field) => [field.key, field.label] as const),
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
    pushKey(context.codeField);
    if (keys.length < 2 && schema?.defaultColumns) {
      for (const key of schema.defaultColumns) {
        if (keys.length >= 2) {
          break;
        }
        if (key !== context.valueField) {
          pushKey(key);
        }
      }
    }
  }

  return keys.map((key) => ({
    key,
    label: fieldMap.get(key) ?? key,
  }));
}

export function getRowId(row: QueryRow, valueField: string): string {
  return normalizeSingleId(row[valueField]) ?? '';
}

export function buildDropdownQueryParams(options: {
  filters?: QueryFilter[];
  keyword?: string;
  pageSize?: number;
  sorts?: QueryParams['sorts'];
}): QueryParams {
  const params: QueryParams = {
    page: 1,
    pageSize: options.pageSize ?? 10,
  };

  const keyword = options.keyword?.trim();
  if (keyword) {
    params.keyword = keyword;
  }

  if (options.filters && options.filters.length > 0) {
    params.filters = options.filters;
  }

  if (options.sorts && options.sorts.length > 0) {
    params.sorts = options.sorts;
  }

  return params;
}

/**
 * 批量反查缓存中缺失的 ID 对应记录。
 * 按 200 条分批请求，且不叠加外部业务 filters，保证历史已选数据正常显示。
 */
export async function hydrateBaseDataRecords(
  entity: string,
  ids: string[],
  cache: Map<string, QueryRow>,
  valueField: string,
): Promise<Map<string, QueryRow>> {
  const missing = normalizeIdList(ids).filter((id) => !cache.has(id));
  if (!entity || missing.length === 0) {
    return cache;
  }

  const chunks: string[][] = [];
  for (let i = 0; i < missing.length; i += MAX_HYDRATE_CHUNK_SIZE) {
    chunks.push(missing.slice(i, i + MAX_HYDRATE_CHUNK_SIZE));
  }

  const pages = await Promise.all(
    chunks.map((chunk) =>
      queryEntityApi(entity, {
        filters: [{ field: valueField, operator: 'in', value: chunk }],
        page: 1,
        pageSize: chunk.length,
      }),
    ),
  );

  for (const page of pages) {
    for (const row of page.items) {
      const id = getRowId(row, valueField);
      if (id) {
        cache.set(id, row);
      }
    }
  }

  return cache;
}
