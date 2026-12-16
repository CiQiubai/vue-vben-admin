import {
  deleteDocumentApi,
  getDocumentApi,
  localeToMultilinguals,
  resolveLocaleText,
  saveDocumentApi,
  toLocaleString,
  updateDocumentApi,
} from './document';
import { queryEntityApi } from './entity-query';

export interface PermissionLanguageItem {
  description?: string;
  language: string;
  name: string;
}

export interface PermissionOption {
  expression: string;
  id: number | string;
  multilinguals?: PermissionLanguageItem[];
  name: string;
}

export interface PermissionCreateParams {
  description?: string;
  expression: string;
  name: string;
}

export interface PermissionDetail {
  description?: string;
  expression: string;
  id: number;
  multilinguals?: PermissionLanguageItem[];
  name: string;
}

export interface PermissionUpdateParams {
  expression: string;
  id: number;
  name: string;
  description?: string;
}

export async function createPermissionApi(data: PermissionCreateParams) {
  return saveDocumentApi('permission', {
    description: toLocaleString(data.description ?? ''),
    expression: data.expression,
    name: toLocaleString(data.name),
  });
}

export async function getAllPermissionsApi() {
  const result = await queryEntityApi('permission', {
    columns: ['id', 'expression', 'name', 'description'],
    pageSize: 200,
    sorts: [{ desc: false, field: 'id' }],
  });
  return result.items.map((row) => ({
    description: row.description,
    expression: String(row.expression ?? ''),
    id: Number(row.id),
    name: String(row.name ?? row.expression ?? ''),
    multilinguals: [],
  })) satisfies PermissionOption[];
}

export async function getPermissionDetailApi(id: number | string) {
  const data = await getDocumentApi('permission', id);
  const name = resolveLocaleText(data.name, String(data.expression ?? ''));
  const description = resolveLocaleText(data.description);
  const nameLocales = localeToMultilinguals(data.name);
  const descriptionLocales = localeToMultilinguals(data.description);
  const languages = new Set([
    ...nameLocales.map((item) => item.language),
    ...descriptionLocales.map((item) => item.language),
  ]);
  return {
    description,
    expression: String(data.expression ?? ''),
    id: data.id,
    multilinguals: [...languages].map((language) => ({
      description:
        descriptionLocales.find((item) => item.language === language)?.name ??
        '',
      language,
      name: nameLocales.find((item) => item.language === language)?.name ?? '',
    })),
    name,
  } satisfies PermissionDetail;
}

export async function updatePermissionApi(data: PermissionUpdateParams) {
  return updateDocumentApi('permission', data.id, {
    description: toLocaleString(data.description ?? ''),
    expression: data.expression,
    name: toLocaleString(data.name),
  });
}

export async function deletePermissionApi(id: number | string) {
  return deleteDocumentApi('permission', id);
}
