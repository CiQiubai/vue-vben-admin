import { requestClient } from '#/api/request';

export interface RoleOption {
  id: number | string;
  name: string;
}

export interface RoleCreateParams {
  name: string;
  permissionIds: number[];
}

export interface RoleDetail {
  id: number;
  name: string;
  permissionIds: number[];
  permissionNames: string[];
}

export interface RoleUpdateParams {
  id: number;
  name: string;
  permissionIds: number[];
}

/**
 * 新增角色
 */
export async function createRoleApi(data: RoleCreateParams) {
  return requestClient.post('/role/add', data);
}

/**
 * 获取所有角色，用于下拉选择
 */
export async function getAllRolesApi() {
  return requestClient.get<RoleOption[]>('/role/all');
}

/**
 * 获取角色详情
 */
export async function getRoleDetailApi(id: number | string) {
  return requestClient.get<RoleDetail>(`/role/${id}`);
}

/**
 * 编辑角色
 */
export async function updateRoleApi(data: RoleUpdateParams) {
  return requestClient.put('/role/update', data);
}

/**
 * 删除角色
 */
export async function deleteRoleApi(id: number | string) {
  return requestClient.delete(`/role/${id}`);
}
