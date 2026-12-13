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
  id: number;
  nickName?: string;
  password?: string;
  roleIds: number[];
}

/** 当前登录用户的资料 */
export interface UserProfile {
  email?: string;
  id: number;
  nickName?: string;
  roles: string[];
  userName: string;
}

/** 修改当前用户资料参数 */
export interface ProfileUpdateParams {
  email: string;
  nickName?: string;
}

/** 修改密码参数 */
export interface ChangePasswordParams {
  newPassword: string;
  oldPassword: string;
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
 * 获取当前登录用户的资料（从数据库读取，改完昵称可立即读回）
 */
export async function getProfileApi() {
  return requestClient.get<UserProfile>('/user/profile');
}

/**
 * 修改当前登录用户的资料
 */
export async function updateProfileApi(data: ProfileUpdateParams) {
  return requestClient.put<UserProfile>('/user/profile', data);
}

/**
 * 修改当前登录用户的密码
 */
export async function changePasswordApi(data: ChangePasswordParams) {
  return requestClient.put('/user/password', data);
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

/**
 * 删除用户
 */
export async function deleteUserApi(id: number | string) {
  return requestClient.delete(`/user/${id}`);
}
