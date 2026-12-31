import type { RouteRecordStringComponent } from '@vben/types';

import type { DocumentData } from './document';

import { requestClient } from '#/api/request';

import {
  deleteDocumentApi,
  entryIds,
  getDocumentApi,
  localeToMultilinguals,
  resolveLocaleText,
  saveDocumentApi,
  toEntryRows,
  toLocaleString,
  updateDocumentApi,
} from './document';
import { queryEntityApi } from './entity-query';
import { getAllPermissionsApi } from './permission';
import { getAllRolesApi } from './role';

export type MenuType = 'catalog' | 'embedded' | 'link' | 'menu';

export interface MenuRoleItem {
  id: string;
  name: string;
}

export interface MenuPermissionItem {
  expression: string;
  id: string;
  name: string;
}

export interface MenuLanguageItem {
  language: string;
  name: string;
}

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
  parentId?: string;
  path: string;
  permissions: MenuPermissionItem[];
  redirect?: string;
  roles: MenuRoleItem[];
  sort: number;
  status: boolean;
  title: string;
  type: MenuType;
}

export type MenuDetail = Omit<MenuListItem, 'children'>;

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

async function toMenuDetail(
  data: DocumentData,
  roles: Array<{ id: number | string; name: string }>,
  permissions: Array<{ expression: string; id: number | string; name: string }>,
): Promise<MenuDetail> {
  const roleIds = entryIds(data, 'roles', 'roleId');
  const permissionIds = entryIds(data, 'permissions', 'permissionId');
  const roleMap = new Map(
    roles.map((item) => [String(item.id), item.name] as const),
  );
  const permissionMap = new Map(
    permissions.map(
      (item) =>
        [
          String(item.id),
          { expression: item.expression, name: item.name },
        ] as const,
    ),
  );

  return {
    affixTab: Boolean(data.affixTab),
    component: data.component ?? undefined,
    hideInMenu: Boolean(data.hideInMenu),
    icon: data.icon ?? undefined,
    id: data.id,
    keepAlive: Boolean(data.keepAlive),
    multilinguals: localeToMultilinguals(data.title),
    name: String(data.name ?? ''),
    parentId:
      data.parentId === null || data.parentId === undefined
        ? undefined
        : String(data.parentId),
    path: String(data.path ?? ''),
    permissions: permissionIds.map((id) => ({
      expression: permissionMap.get(id)?.expression ?? '',
      id,
      name: permissionMap.get(id)?.name ?? '',
    })),
    redirect: data.redirect ?? undefined,
    roles: roleIds.map((id) => ({ id, name: roleMap.get(id) ?? '' })),
    sort: Number(data.sort ?? 0),
    status: data.status !== false,
    title: resolveLocaleText(data.title, String(data.name ?? '')),
    type: (data.type ?? 'menu') as MenuType,
  };
}

export async function getAllMenusApi() {
  return requestClient.get<RouteRecordStringComponent[]>('/menu/all');
}

export async function getMenuListApi() {
  const [result, roles, permissions] = await Promise.all([
    queryEntityApi('menu', {
      columns: [
        'id',
        'parentId',
        'name',
        'type',
        'path',
        'component',
        'redirect',
        'title',
        'icon',
        'sort',
        'hideInMenu',
        'keepAlive',
        'affixTab',
        'status',
      ],
      pageSize: 200,
      sorts: [{ desc: false, field: 'sort' }],
    }),
    getAllRolesApi(),
    getAllPermissionsApi(),
  ]);

  const details = await Promise.all(
    result.items.map(async (row) =>
      toMenuDetail(
        await getDocumentApi('menu', String(row.id)),
        roles,
        permissions,
      ),
    ),
  );
  const nodes = new Map(
    details.map(
      (item) => [item.id, { ...item, children: [] as MenuListItem[] }] as const,
    ),
  );
  const roots: MenuListItem[] = [];

  for (const item of details.toSorted(
    (left, right) => left.sort - right.sort || compareIds(left.id, right.id),
  )) {
    const node = nodes.get(item.id);
    if (!node) {
      continue;
    }
    const parent = item.parentId ? nodes.get(item.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function compareIds(left: string, right: string): number {
  if (left.length !== right.length) {
    return left.length - right.length;
  }

  return left.localeCompare(right);
}

export async function getMenuDetailApi(id: number | string) {
  const [data, roles, permissions] = await Promise.all([
    getDocumentApi('menu', id),
    getAllRolesApi(),
    getAllPermissionsApi(),
  ]);
  return await toMenuDetail(data, roles, permissions);
}

function toMenuPayload(data: MenuCreateParams) {
  return {
    affixTab: data.affixTab,
    component: data.component ?? null,
    entries: {
      permissions: toEntryRows(data.permissionIds, 'permissionId'),
      roles: toEntryRows(data.roleIds, 'roleId'),
    },
    hideInMenu: data.hideInMenu,
    icon: data.icon ?? null,
    keepAlive: data.keepAlive,
    name: data.name,
    parentId: data.parentId ?? null,
    path: data.path,
    redirect: data.redirect ?? null,
    sort: data.sort,
    status: data.status,
    title: toLocaleString(data.title),
    type: data.type,
  };
}

export async function createMenuApi(data: MenuCreateParams) {
  return saveDocumentApi('menu', toMenuPayload(data));
}

export async function updateMenuApi(data: MenuUpdateParams) {
  return updateDocumentApi('menu', data.id, toMenuPayload(data));
}

export async function deleteMenuApi(id: number | string) {
  return deleteDocumentApi('menu', id);
}
