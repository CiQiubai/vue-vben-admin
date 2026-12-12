import type { RouteRecordStringComponent } from '@vben/types';

import { requestClient } from '#/api/request';

/** 菜单类型：目录、菜单、内嵌、外链 */
export type MenuType = 'catalog' | 'embedded' | 'link' | 'menu';

/** 菜单授权的角色 */
export interface MenuRoleItem {
  id: number;
  name: string;
}

/** 菜单授权的权限 */
export interface MenuPermissionItem {
  expression: string;
  id: number;
  name: string;
}

/** 菜单的多语言标题 */
export interface MenuLanguageItem {
  /** 语言标记，如 zh-CN、en-US */
  language: string;
  /** 该语言下的菜单标题 */
  name: string;
}

/** 菜单管理树的节点，字段与后端 Menu 实体一致 */
export interface MenuListItem {
  affixTab: boolean;
  children: MenuListItem[];
  component?: string;
  hideInMenu: boolean;
  icon?: string;
  id: number;
  keepAlive: boolean;
  multilinguals: MenuLanguageItem[];
  name: string;
  parentId?: number;
  path: string;
  permissions: MenuPermissionItem[];
  redirect?: string;
  roles: MenuRoleItem[];
  sort: number;
  status: boolean;
  title: string;
  type: MenuType;
}

/** 菜单详情 */
export type MenuDetail = Omit<MenuListItem, 'children'>;

/** 新增菜单参数 */
export interface MenuCreateParams {
  affixTab: boolean;
  component?: string;
  hideInMenu: boolean;
  icon?: string;
  keepAlive: boolean;
  multilinguals?: MenuLanguageItem[];
  name: string;
  parentId?: number;
  path: string;
  permissionIds: number[];
  redirect?: string;
  roleIds: number[];
  sort: number;
  status: boolean;
  title: string;
  type: MenuType;
}

/** 编辑菜单参数 */
export interface MenuUpdateParams extends MenuCreateParams {
  id: number;
}

/**
 * 获取用户所有菜单
 */
export async function getAllMenusApi() {
  return requestClient.get<RouteRecordStringComponent[]>('/menu/all');
}

/**
 * 获取全部菜单树（含停用），供菜单管理页使用
 */
export async function getMenuListApi() {
  return requestClient.get<MenuListItem[]>('/menu/list');
}

/**
 * 获取菜单详情
 */
export async function getMenuDetailApi(id: number | string) {
  return requestClient.get<MenuDetail>(`/menu/${id}`);
}

/**
 * 新增菜单
 */
export async function createMenuApi(data: MenuCreateParams) {
  return requestClient.post('/menu/add', data);
}

/**
 * 编辑菜单
 */
export async function updateMenuApi(data: MenuUpdateParams) {
  return requestClient.put('/menu/update', data);
}

/**
 * 删除菜单
 */
export async function deleteMenuApi(id: number | string) {
  return requestClient.delete(`/menu/${id}`);
}
