import type { UserInfo } from '@vben/types';

import { requestClient } from '#/api/request';

import {
  basedataLabels,
  deleteEntityApi,
  getEntityApi,
  normalizeIds,
  saveEntityApi,
  updateEntityApi,
} from './entity';

export interface UserCreateParams {
  email: string;
  nickName?: string;
  password: string;
  roleIds: string[];
  userName: string;
}

export interface UserDetail {
  email?: string;
  id: string;
  nickName?: string;
  roleIds: string[];
  roleNames: string[];
  userName: string;
}

export interface UserUpdateParams {
  email: string;
  id: string;
  nickName?: string;
  password?: string;
  roleIds: string[];
}

export interface UserProfile {
  email?: string;
  id: string;
  nickName?: string;
  roles: string[];
  userName: string;
}

export interface ProfileUpdateParams {
  email: string;
  nickName?: string;
}

export interface ChangePasswordParams {
  newPassword: string;
  oldPassword: string;
}

export async function createUserApi(data: UserCreateParams) {
  return saveEntityApi('user', {
    email: data.email,
    nickName: data.nickName ?? null,
    password: data.password,
    roles: normalizeIds(data.roleIds),
    userName: data.userName,
  });
}

export async function getUserDetailApi(id: number | string) {
  const data = await getEntityApi('user', id);
  return {
    email: data.email,
    id: data.id,
    nickName: data.nickName,
    roleIds: normalizeIds(data.roles),
    roleNames: basedataLabels(data.roles, 'name'),
    userName: String(data.userName ?? ''),
  } satisfies UserDetail;
}

export async function getUserInfoApi() {
  return requestClient.get<UserInfo>('/user/info');
}

export async function getProfileApi() {
  return requestClient.get<UserProfile>('/user/profile');
}

export async function updateProfileApi(data: ProfileUpdateParams) {
  return requestClient.put<UserProfile>('/user/profile', data);
}

export async function changePasswordApi(data: ChangePasswordParams) {
  return requestClient.put('/user/password', data);
}

export async function updateUserApi(data: UserUpdateParams) {
  const payload: Record<string, any> = {
    email: data.email,
    nickName: data.nickName ?? null,
    roles: normalizeIds(data.roleIds),
  };
  if (data.password) {
    payload.password = data.password;
  }
  return updateEntityApi('user', data.id, payload);
}

export async function deleteUserApi(id: number | string) {
  return deleteEntityApi('user', id);
}
