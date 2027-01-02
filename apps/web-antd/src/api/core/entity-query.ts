import { requestClient } from '#/api/request';
import { getCurrentLocale } from '#/locales';

import { clearBasedataSchemaCache } from './basedata';
import { normalizeId, normalizeIds } from './entity';

export type QueryFieldType =
  | 'boolean'
  | 'date'
  | 'dateTime'
  | 'list'
  | 'number'
  | 'reference'
  | 'text'
  | 'time';

export type QueryOperatorName =
  | 'between'
  | 'contains'
  | 'endsWith'
  | 'equals'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'in'
  | 'isNotNull'
  | 'isNull'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'notBetween'
  | 'notContains'
  | 'notEndsWith'
  | 'notEquals'
  | 'notIn'
  | 'notStartsWith'
  | 'startsWith';

export interface QueryFieldOption {
  label: string;
  value: any;
}

export interface QueryFieldReference {
  entity: string;
  labelField: string;
  valueField: string;
}

export interface QueryField {
  filterable: boolean;
  isKey: boolean;
  key: string;
  label: string;
  operators: QueryOperatorName[];
  /** 引用子列的父字段键；本体字段为空 */
  parentKey?: string;
  quickFilter: boolean;
  reference?: QueryFieldReference;
  sortable: boolean;
  type: QueryFieldType;
  visible: boolean;
}

export interface QuerySchema {
  defaultColumns: string[];
  defaultSort: QuerySort[];
  entity: string;
  fields: QueryField[];
  keyField: string;
  keyword: { enabled: boolean };
  pageSize: { default: number; max: number };
  title?: string;
}

export type QueryRow = Record<string, any>;

export interface QueryFilter {
  field: string;
  operator: QueryOperatorName;
  value?: any;
}

export interface QuerySort {
  desc: boolean;
  field: string;
}

export interface QueryParams {
  columns?: string[];
  /** 平铺的过滤条件，全部按 AND 组合。 */
  filters?: QueryFilter[];
  keyword?: string;
  page?: number;
  pageSize?: number;
  sorts?: QuerySort[];
}

export interface QueryPageResult {
  items: QueryRow[];
  total: number;
}

export interface QueryLanguageName {
  language: string;
  name: string;
}

/** 实体字段的查询配置 */
export interface QueryFieldConfigItem {
  /** 是否作为列表默认显示列 */
  defaultColumn: boolean;
  isKey: boolean;
  key: string;
  label: string;
  languages: QueryLanguageName[];
  /** 是否允许修改显示名（主键、引用子列与计算字段为只读） */
  nameEditable: boolean;
  /** 引用子列的父字段键；本体字段为空 */
  parentKey?: string;
  showInQuery: boolean;
  type: QueryFieldType;
}

/** 实体管理列表项 */
export interface QueryEntityConfigItem {
  entityKey: string;
  fields: QueryFieldConfigItem[];
  label: string;
  languages: QueryLanguageName[];
  showInQuery: boolean;
}

export interface UpdateQueryFieldConfig {
  /** 列表默认显示列；不传表示不修改 */
  defaultColumn?: boolean;
  key: string;
  /** 字段名称；不传表示不修改 */
  languages?: QueryLanguageName[];
  /** 显示在查询；不传表示不修改 */
  showInQuery?: boolean;
}

export interface UpdateQueryEntityConfig {
  fields?: UpdateQueryFieldConfig[];
  /** 实体名称；不传表示不修改 */
  languages?: QueryLanguageName[];
  /** 显示在查询；不传表示不修改 */
  showInQuery?: boolean;
}

const MAX_IN_CHUNK_SIZE = 200;
const schemaCache = new Map<string, Promise<QuerySchema>>();

function schemaCacheKey(entity: string): string {
  return `${getCurrentLocale()}::${entity}`;
}

/**
 * 获取实体的查询字段描述，内置按语言隔离的并发去重缓存（供 EntityQueryGrid 与 BaseData 共用）。
 */
export function getQuerySchemaApi(entity: string): Promise<QuerySchema> {
  const key = schemaCacheKey(entity);
  const cached = schemaCache.get(key);
  if (cached) {
    return cached;
  }

  const pending = requestClient
    .get<QuerySchema>(`/entity-query/${entity}/schema`)
    .catch((error) => {
      schemaCache.delete(key);
      throw error;
    });
  schemaCache.set(key, pending);
  return pending;
}

/**
 * 清理指定实体或全部实体的查询 schema 缓存。
 */
export function clearQuerySchemaCache(entity?: string) {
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

/** 执行实体查询 */
export async function queryEntityApi(entity: string, params: QueryParams) {
  return requestClient.post<QueryPageResult>(
    `/entity-query/${entity}/query`,
    params,
  );
}

/**
 * 按 ID 列表精准反查关联实体展示名称（使用 `in` 分块过滤，空列表 0 请求，避免全表 200 条截断）。
 */
export async function resolveEntityLabelsApi(
  entity: string,
  ids: string[],
  labelField = 'name',
): Promise<string[]> {
  const normalized = normalizeIds(ids);
  if (normalized.length === 0) {
    return [];
  }

  const chunks: string[][] = [];
  for (let i = 0; i < normalized.length; i += MAX_IN_CHUNK_SIZE) {
    chunks.push(normalized.slice(i, i + MAX_IN_CHUNK_SIZE));
  }

  const pages = await Promise.all(
    chunks.map((chunk) =>
      queryEntityApi(entity, {
        columns: ['id', labelField],
        filters: [{ field: 'id', operator: 'in', value: chunk }],
        page: 1,
        pageSize: chunk.length,
      }),
    ),
  );

  const map = new Map<string, string>();
  for (const page of pages) {
    for (const row of page.items) {
      const id = normalizeId(row.id);
      if (id) {
        map.set(id, String(row[labelField] ?? ''));
      }
    }
  }

  return normalized
    .map((id) => map.get(id))
    .filter((label): label is string => Boolean(label));
}

/** 实体管理列表 */
export async function getQueryConfigEntitiesApi() {
  return requestClient.get<QueryEntityConfigItem[]>('/query-config/entities');
}

/** 单个实体的配置 */
export async function getQueryConfigEntityApi(entityKey: string) {
  return requestClient.get<QueryEntityConfigItem>(
    `/query-config/entities/${entityKey}`,
  );
}

/** 保存实体的显示开关、多语言名称与字段配置；成功后自动失效该实体的查询与基础资料 schema 缓存。 */
export async function saveQueryConfigEntityApi(
  entityKey: string,
  data: UpdateQueryEntityConfig,
) {
  const result = await requestClient.put(
    `/query-config/entities/${entityKey}`,
    data,
  );
  clearQuerySchemaCache(entityKey);
  clearBasedataSchemaCache(entityKey);
  return result;
}
