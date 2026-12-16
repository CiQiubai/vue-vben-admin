import {
  deleteDocumentApi,
  entryIds,
  getDocumentApi,
  saveDocumentApi,
  toEntryRows,
  updateDocumentApi,
} from './document';
import { queryEntityApi } from './entity-query';
import { getAllPermissionsApi } from './permission';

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

export async function createRoleApi(data: RoleCreateParams) {
  return saveDocumentApi('role', {
    entries: { permissions: toEntryRows(data.permissionIds, 'permissionId') },
    name: data.name,
  });
}

export async function getAllRolesApi() {
  const result = await queryEntityApi('role', {
    columns: ['id', 'name'],
    pageSize: 200,
    sorts: [{ desc: false, field: 'id' }],
  });
  return result.items.map((row) => ({
    id: Number(row.id),
    name: String(row.name ?? ''),
  })) satisfies RoleOption[];
}

export async function getRoleDetailApi(id: number | string) {
  const data = await getDocumentApi('role', id);
  const permissionIds = entryIds(data, 'permissions', 'permissionId');
  const permissions = await getAllPermissionsApi();
  const names = new Map(
    permissions.map((item) => [item.id, item.name] as const),
  );
  return {
    id: data.id,
    name: String(data.name ?? ''),
    permissionIds,
    permissionNames: permissionIds
      .map((permissionId) => names.get(permissionId))
      .filter(Boolean) as string[],
  } satisfies RoleDetail;
}

export async function updateRoleApi(data: RoleUpdateParams) {
  return updateDocumentApi('role', data.id, {
    entries: { permissions: toEntryRows(data.permissionIds, 'permissionId') },
    name: data.name,
  });
}

export async function deleteRoleApi(id: number | string) {
  return deleteDocumentApi('role', id);
}
