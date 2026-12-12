import { requestClient } from '#/api/request';

export type QueryFieldType =
  | 'boolean'
  | 'date'
  | 'dateTime'
  | 'enum'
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

/** 过滤分组的连接逻辑。 */
export type QueryLogic = 'and' | 'or';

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
  options?: QueryFieldOption[];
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

/** 过滤条件树：条件与子分组按 logic 组合。 */
export interface QueryFilterGroup {
  filters?: QueryFilter[];
  groups?: QueryFilterGroup[];
  logic: QueryLogic;
}

export interface QuerySort {
  desc: boolean;
  field: string;
}

export interface QueryParams {
  columns?: string[];
  filter?: QueryFilterGroup;
  keyword?: string;
  page?: number;
  pageSize?: number;
  sorts?: QuerySort[];
}

export interface QueryPageResult {
  items: QueryRow[];
  total: number;
}

export interface QueryEntityOption {
  key: string;
  title?: string;
}

export interface QueryLanguageName {
  language: string;
  name: string;
}

/** 实体字段的查询配置 */
export interface QueryFieldConfigItem {
  isKey: boolean;
  key: string;
  label: string;
  languages: QueryLanguageName[];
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
  key: string;
  languages: QueryLanguageName[];
  showInQuery: boolean;
}

export interface UpdateQueryEntityConfig {
  fields: UpdateQueryFieldConfig[];
  languages: QueryLanguageName[];
  showInQuery: boolean;
}

export interface RoleQueryFieldItem {
  isKey: boolean;
  key: string;
  label: string;
  visible: boolean;
}

export interface RoleQueryEntityItem {
  entityKey: string;
  fields: RoleQueryFieldItem[];
  label: string;
  visible: boolean;
}

export interface RoleQueryConfig {
  entities: RoleQueryEntityItem[];
  roleId: number;
  roleName: string;
}

export interface UpdateRoleQueryConfig {
  entities: {
    entityKey: string;
    fields: { key: string; visible: boolean }[];
    visible: boolean;
  }[];
}

/** 某个实体对当前用户开放的字段描述 */
export async function getQuerySchemaApi(entity: string) {
  return requestClient.get<QuerySchema>(`/advanced-query/${entity}/schema`);
}

/** 当前用户可查询的实体 */
export async function getQueryEntitiesApi() {
  return requestClient.get<QueryEntityOption[]>('/advanced-query/entities');
}

/** 执行实体查询 */
export async function queryEntityApi(entity: string, params: QueryParams) {
  return requestClient.post<QueryPageResult>(
    `/advanced-query/${entity}/query`,
    params,
  );
}

/** 引用字段候选项 */
export async function getQueryFieldOptionsApi(
  entity: string,
  field: string,
  keyword?: string,
  limit = 20,
) {
  return requestClient.get<QueryFieldOption[]>(
    `/advanced-query/${entity}/fields/${field}/options`,
    { params: { keyword, limit } },
  );
}

/** 实体管理列表 */
export async function getQueryConfigEntitiesApi() {
  return requestClient.get<QueryEntityConfigItem[]>('/query-config/entities');
}

/** 保存实体的显示开关、多语言名称与字段配置 */
export async function saveQueryConfigEntityApi(
  entityKey: string,
  data: UpdateQueryEntityConfig,
) {
  return requestClient.put(`/query-config/entities/${entityKey}`, data);
}

/** 读取角色的实体查询配置 */
export async function getRoleQueryConfigApi(roleId: number | string) {
  return requestClient.get<RoleQueryConfig>(`/query-config/roles/${roleId}`);
}

/** 整体替换角色的实体与字段可见性 */
export async function saveRoleQueryConfigApi(
  roleId: number | string,
  data: UpdateRoleQueryConfig,
) {
  return requestClient.put(`/query-config/roles/${roleId}`, data);
}
