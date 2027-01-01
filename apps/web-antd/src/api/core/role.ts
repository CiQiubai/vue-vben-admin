import {
  basedataLabels,
  deleteEntityApi,
  getEntityApi,
  normalizeIds,
  saveEntityApi,
  updateEntityApi,
} from './entity';

export interface RoleCreateParams {
  name: string;
  permissionIds: string[];
}

export interface RoleDetail {
  id: string;
  name: string;
  permissionIds: string[];
  permissionNames: string[];
}

export interface RoleUpdateParams {
  id: string;
  name: string;
  permissionIds: string[];
}

export async function createRoleApi(data: RoleCreateParams) {
  return saveEntityApi('role', {
    name: data.name,
    permissions: normalizeIds(data.permissionIds),
  });
}

export async function getRoleDetailApi(id: number | string) {
  const data = await getEntityApi('role', id);
  return {
    id: data.id,
    name: String(data.name ?? ''),
    permissionIds: normalizeIds(data.permissions),
    permissionNames: basedataLabels(data.permissions, 'name', 'expression'),
  } satisfies RoleDetail;
}

export async function updateRoleApi(data: RoleUpdateParams) {
  return updateEntityApi('role', data.id, {
    name: data.name,
    permissions: normalizeIds(data.permissionIds),
  });
}

export async function deleteRoleApi(id: number | string) {
  return deleteEntityApi('role', id);
}
