import type {
  QueryFilter,
  QueryPageResult,
  QueryParams,
  QueryRow,
  QuerySchema,
  QuerySort,
} from './entity-query';

import { requestClient } from '#/api/request';
import { getCurrentLocale } from '#/locales';

export interface BasedataSchema extends QuerySchema {
  /** 编码字段键（来自实体元数据，按可见性裁剪） */
  codeField?: string;
  /** 名称字段键（来自实体元数据，按可见性裁剪） */
  nameField?: string;
}

export interface BasedataOptionsParams {
  /** 额外需要的精简展示字段；后端自动包含主键、编码与名称字段 */
  fields?: string[];
  /** 附加过滤条件，全部按 AND 组合 */
  filters?: QueryFilter[];
  keyword?: string;
  page?: number;
  pageSize?: number;
  sorts?: QuerySort[];
}

export interface BasedataResolveParams {
  /** 额外需要的精简展示字段；后端自动包含主键、值字段、编码与名称字段 */
  fields?: string[];
  /** 待反查的键值列表（单次最多 200 条） */
  ids: string[];
  /** 值字段，默认为主键 id */
  valueField?: string;
}

export type BasedataQueryParams = QueryParams;

const basedataSchemaCache = new Map<string, Promise<BasedataSchema>>();

function schemaCacheKey(entity: string): string {
  return `${getCurrentLocale()}::${entity}`;
}

/**
 * 获取基础资料的查询描述，内置按语言隔离的并发去重缓存。
 */
export function getBasedataSchemaApi(entity: string): Promise<BasedataSchema> {
  const key = schemaCacheKey(entity);
  const cached = basedataSchemaCache.get(key);
  if (cached) {
    return cached;
  }

  const pending = requestClient
    .get<BasedataSchema>(`/basedata/${entity}/schema`)
    .catch((error) => {
      basedataSchemaCache.delete(key);
      throw error;
    });
  basedataSchemaCache.set(key, pending);
  return pending;
}

/**
 * 清理指定实体或全部实体的基础资料 schema 缓存。
 */
export function clearBasedataSchemaCache(entity?: string) {
  if (!entity) {
    basedataSchemaCache.clear();
    return;
  }

  const suffix = `::${entity}`;
  for (const key of basedataSchemaCache.keys()) {
    if (key.endsWith(suffix)) {
      basedataSchemaCache.delete(key);
    }
  }
}

/** 基础资料下拉候选查询（强制精简投影）。 */
export async function queryBasedataOptionsApi(
  entity: string,
  params: BasedataOptionsParams,
) {
  return requestClient.post<QueryPageResult>(
    `/basedata/${entity}/options`,
    params,
  );
}

/** 基础资料批量 ID 回显反查（强制精简投影且跳过总数统计）。 */
export async function resolveBasedataApi(
  entity: string,
  params: BasedataResolveParams,
) {
  return requestClient.post<QueryRow[]>(`/basedata/${entity}/resolve`, params);
}

/** 基础资料 F7 弹出列表查询（按可见列裁剪投影）。 */
export async function queryBasedataApi(
  entity: string,
  params: BasedataQueryParams,
) {
  return requestClient.post<QueryPageResult>(
    `/basedata/${entity}/query`,
    params,
  );
}
