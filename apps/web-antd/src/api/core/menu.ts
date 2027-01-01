import type { RouteRecordStringComponent } from '@vben/types';

import { requestClient } from '#/api/request';

import {
  deleteEntityApi,
  getEntityApi,
  normalizeId,
  normalizeIds,
  resolveLocaleText,
  saveEntityApi,
  toLocaleString,
  updateEntityApi,
} from './entity';

export type MenuType = 'catalog' | 'embedded' | 'link' | 'menu';

export interface MenuLanguageItem {
  language: string;
  name: string;
}

/** 菜单管理列表项：整棵树由后端 `/menu/list` 组装，授权只展示名称。 */
export interface MenuListItem {
  affixTab: boolean;
  children: MenuListItem[];
  component?: string;
  hideInMenu: boolean;
  icon?: string;
  id: string;
  keepAlive: boolean;
  multilinguals: MenuLanguageItem[];
  name: string;
  path: string;
  permissions: string[];
  redirect?: string;
  roles: string[];
  sort: number;
  status: boolean;
  title: string;
  type: MenuType;
}

/** 菜单详情：来自实体接口，仅保留编辑表单所需的原始字段与授权 ID。 */
export interface MenuDetail {
  affixTab: boolean;
  component?: string;
  hideInMenu: boolean;
  icon?: string;
  id: string;
  keepAlive: boolean;
  name: string;
  parentId?: string;
  path: string;
  permissionIds: string[];
  redirect?: string;
  roleIds: string[];
  sort: number;
  status: boolean;
  title: string;
  type: MenuType;
}

export interface MenuCreateParams {
  affixTab: boolean;
  component?: string;
  hideInMenu: boolean;
  icon?: string;
  keepAlive: boolean;
  name: string;
  parentId?: string;
  path: string;
  permissionIds: string[];
  redirect?: string;
  roleIds: string[];
  sort: number;
  status: boolean;
  title: string;
  type: MenuType;
}

export interface MenuUpdateParams extends MenuCreateParams {
  id: string;
}

export async function getAllMenusApi() {
  return requestClient.get<RouteRecordStringComponent[]>('/menu/all');
}

export async function getMenuListApi() {
  return requestClient.get<MenuListItem[]>('/menu/list');
}

export async function getMenuDetailApi(id: number | string) {
  const data = await getEntityApi('menu', id);
  return {
    affixTab: Boolean(data.affixTab),
    component: data.component ?? undefined,
    hideInMenu: Boolean(data.hideInMenu),
    icon: data.icon ?? undefined,
    id: data.id,
    keepAlive: Boolean(data.keepAlive),
    name: String(data.name ?? ''),
    parentId: normalizeId(data.parentId),
    path: String(data.path ?? ''),
    permissionIds: normalizeIds(data.permissions),
    redirect: data.redirect ?? undefined,
    roleIds: normalizeIds(data.roles),
    sort: Number(data.sort ?? 0),
    status: data.status !== false,
    title: resolveLocaleText(data.title, String(data.name ?? '')),
    type: (data.type ?? 'menu') as MenuType,
  } satisfies MenuDetail;
}

function toMenuPayload(data: MenuCreateParams) {
  return {
    affixTab: data.affixTab,
    component: data.component ?? null,
    hideInMenu: data.hideInMenu,
    icon: data.icon ?? null,
    keepAlive: data.keepAlive,
    name: data.name,
    parentId: data.parentId ?? null,
    path: data.path,
    permissions: normalizeIds(data.permissionIds),
    redirect: data.redirect ?? null,
    roles: normalizeIds(data.roleIds),
    sort: data.sort,
    status: data.status,
    title: toLocaleString(data.title),
    type: data.type,
  };
}

export async function createMenuApi(data: MenuCreateParams) {
  return saveEntityApi('menu', toMenuPayload(data));
}

export async function updateMenuApi(data: MenuUpdateParams) {
  return updateEntityApi('menu', data.id, toMenuPayload(data));
}

export async function deleteMenuApi(id: number | string) {
  return deleteEntityApi('menu', id);
}
