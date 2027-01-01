import {
  deleteEntityApi,
  getEntityApi,
  resolveLocaleText,
  saveEntityApi,
  toLocaleString,
  updateEntityApi,
} from './entity';

export interface PermissionCreateParams {
  description?: string;
  expression: string;
  name: string;
}

export interface PermissionDetail {
  description?: string;
  expression: string;
  id: string;
  name: string;
}

export interface PermissionUpdateParams {
  description?: string;
  expression: string;
  id: string;
  name: string;
}

export async function createPermissionApi(data: PermissionCreateParams) {
  return saveEntityApi('permission', {
    description: toLocaleString(data.description ?? ''),
    expression: data.expression,
    name: toLocaleString(data.name),
  });
}

export async function getPermissionDetailApi(id: number | string) {
  const data = await getEntityApi('permission', id);
  return {
    description: resolveLocaleText(data.description),
    expression: String(data.expression ?? ''),
    id: data.id,
    name: resolveLocaleText(data.name, String(data.expression ?? '')),
  } satisfies PermissionDetail;
}

export async function updatePermissionApi(data: PermissionUpdateParams) {
  return updateEntityApi('permission', data.id, {
    description: toLocaleString(data.description ?? ''),
    expression: data.expression,
    name: toLocaleString(data.name),
  });
}

export async function deletePermissionApi(id: number | string) {
  return deleteEntityApi('permission', id);
}
