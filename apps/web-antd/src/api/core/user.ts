import type { UserInfo } from '@vben/types';

import { requestClient } from '#/api/request';

import {
  deleteDocumentApi,
  entryIds,
  getDocumentApi,
  saveDocumentApi,
  toEntryRows,
  updateDocumentApi,
} from './document';
import { queryEntityApi } from './entity-query';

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

export interface UserProfile {
  email?: string;
  id: number;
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

async function loadRoleNames(roleIds: number[]) {
  if (roleIds.length === 0) {
    return [];
  }

  const result = await queryEntityApi('role', {
    columns: ['id', 'name'],
    pageSize: 200,
  });
  const names = new Map(
    result.items.map(
      (row) => [Number(row.id), String(row.name ?? '')] as const,
    ),
  );
  return roleIds.map((id) => names.get(id)).filter(Boolean) as string[];
}

export async function createUserApi(data: UserCreateParams) {
  return saveDocumentApi('user', {
    email: data.email,
    entries: { roles: toEntryRows(data.roleIds, 'roleId') },
    nickName: data.nickName ?? null,
    password: data.password,
    userName: data.userName,
  });
}

export async function getUserDetailApi(id: number | string) {
  const data = await getDocumentApi('user', id);
  const roleIds = entryIds(data, 'roles', 'roleId');
  const roleNames = await loadRoleNames(roleIds);
  return {
    email: data.email,
    id: data.id,
    nickName: data.nickName,
    roleIds,
    roleNames,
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
  const existing = await getDocumentApi('user', data.id);
  const payload: Record<string, any> = {
    email: data.email,
    entries: { roles: toEntryRows(data.roleIds, 'roleId') },
    nickName: data.nickName ?? null,
    phoneNumber: existing.phoneNumber ?? null,
    userName: existing.userName,
  };
  if (data.password) {
    payload.password = data.password;
  }
  return updateDocumentApi('user', data.id, payload);
}

export async function deleteUserApi(id: number | string) {
  return deleteDocumentApi('user', id);
}
