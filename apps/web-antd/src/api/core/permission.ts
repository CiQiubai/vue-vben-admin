import type { PagedResult, PageParams } from './types';

import { requestClient } from '#/api/request';

export interface PermissionLanguageItem {
  description?: string;
  language: string;
  name: string;
}

export interface PermissionListItem {
  description: string;
  expression: string;
  id: number;
  multilinguals?: PermissionLanguageItem[];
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
  multilinguals?: PermissionLanguageItem[];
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
  multilinguals?: PermissionLanguageItem[];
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
 * 获取权限列表
 */
export async function getPermissionListApi(params: PageParams) {
  return requestClient.get<PagedResult<PermissionListItem>>(
    '/permission/list',
    {
      params,
    },
  );
}

/**
 * 编辑权限
 */
export async function updatePermissionApi(data: PermissionUpdateParams) {
  return requestClient.put('/permission/update', data);
}
