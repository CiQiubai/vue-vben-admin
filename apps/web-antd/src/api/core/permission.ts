import { requestClient } from '#/api/request';

export interface PermissionLanguageItem {
  description?: string;
  language: string;
  name: string;
}

export interface PermissionOption {
  expression: string;
  id: number | string;
  multilinguals?: PermissionLanguageItem[];
  name: string;
}

export interface PermissionCreateParams {
  description?: string;
  expression: string;
  name: string;
}

export interface PermissionDetail {
  description?: string;
  expression: string;
  id: number;
  multilinguals?: PermissionLanguageItem[];
  name: string;
}

export interface PermissionUpdateParams {
  description?: string;
  expression: string;
  id: number;
  name: string;
}

/**
 * 新增权限
 */
export async function createPermissionApi(data: PermissionCreateParams) {
  return requestClient.post('/permission/add', data);
}

/**
 * 获取所有权限，用于选择
 */
export async function getAllPermissionsApi() {
  return requestClient.get<PermissionOption[]>('/permission/all');
}

/**
 * 获取权限详情
 */
export async function getPermissionDetailApi(id: number | string) {
  return requestClient.get<PermissionDetail>(`/permission/${id}`);
}

/**
 * 编辑权限
 */
export async function updatePermissionApi(data: PermissionUpdateParams) {
  return requestClient.put('/permission/update', data);
}

/**
 * 删除权限
 */
export async function deletePermissionApi(id: number | string) {
  return requestClient.delete(`/permission/${id}`);
}
