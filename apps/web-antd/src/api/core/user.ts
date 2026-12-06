import type { UserInfo } from '@vben/types';

import type { PagedResult, PageParams } from './types';

import { requestClient } from '#/api/request';

export interface UserListItem {
  email: string;
  id: number;
  nickName: string;
  roles: string[];
  userName: string;
}

export interface UserCreateParams {
  email: string;
  nickName?: string;
  password: string;
  roleIds: number[];
  userName: string;
}

export interface UserDetail {
  email?: string;
  id: number;
  nickName?: string;
  roleIds: number[];
  roleNames: string[];
  userName: string;
}

export interface UserUpdateParams {
  email: string;
  id: number | string;
  nickName?: string;
  password?: string;
  roleIds: number[];
}

/**
 * 新增用户
 */
export async function createUserApi(data: UserCreateParams) {
  return requestClient.post('/user/add', data);
}

/**
 * 获取用户详情
 */
export async function getUserDetailApi(id: number | string) {
  return requestClient.get<UserDetail>(`/user/${id}`);
}

/**
 * 获取用户信息
 */
export async function getUserInfoApi() {
  return requestClient.get<UserInfo>('/user/info');
}

/**
 * 获取用户列表
 */
export async function getUserListApi(params: PageParams) {
  return requestClient.get<PagedResult<UserListItem>>('/user/list', { params });
}

/**
 * 编辑用户
 */
export async function updateUserApi(data: UserUpdateParams) {
  return requestClient.put('/user/update', data);
}
