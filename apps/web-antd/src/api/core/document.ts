import { i18n } from '@vben/locales';

import { requestClient } from '#/api/request';

export type LocaleStringValue =
  | null
  | Record<string, string>
  | string
  | undefined;

export interface DocumentData {
  [key: string]: any;
  entries?: Record<string, any[]>;
  id: string;
}

export interface DocumentFieldSchema {
  columnName?: string;
  defaultValue?: string;
  displayName: string;
  fieldType: string;
  isRequired: boolean;
  key: string;
  maxLength?: number;
}

export interface DocumentEntitySchema {
  displayName: string;
  entries: DocumentEntitySchema[];
  fields: DocumentFieldSchema[];
  key: string;
  level: number;
  tableName: string;
}

export interface DocumentSchema {
  codeField?: string;
  displayName: string;
  enableEdit: boolean;
  enableQuery: boolean;
  id: string;
  key: string;
  kind: string;
  mainEntity: DocumentEntitySchema;
  nameField?: string;
}

const LCID_BY_LANGUAGE: Record<string, number> = {
  'en-US': 1033,
  'zh-CN': 2052,
};

export function currentLcid(): number {
  const language = i18n.global.locale.value || 'zh-CN';
  return LCID_BY_LANGUAGE[language] ?? 2052;
}

export function toLocaleString(value: string): Record<string, string> {
  return { [String(currentLcid())]: value };
}

export function resolveLocaleText(
  value: LocaleStringValue,
  fallback = '',
): string {
  if (typeof value === 'string') {
    return value;
  }

  if (!value || typeof value !== 'object') {
    return fallback;
  }

  return (
    value[String(currentLcid())] ??
    value['2052'] ??
    value['1033'] ??
    Object.values(value).find((item) => typeof item === 'string' && item) ??
    fallback
  );
}

export function localeToMultilinguals(
  value: LocaleStringValue,
): Array<{ language: string; name: string }> {
  if (!value || typeof value !== 'object') {
    return [];
  }

  const result: Array<{ language: string; name: string }> = [];
  if (value['2052']) {
    result.push({ language: 'zh-CN', name: value['2052'] });
  }
  if (value['1033']) {
    result.push({ language: 'en-US', name: value['1033'] });
  }
  return result;
}

export function toIdString(value: unknown): string | undefined {
  if (typeof value === 'string' && /^[1-9]\d*$/.test(value)) {
    return value;
  }

  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
    return String(value);
  }

  return undefined;
}

export function entryIds(
  data: DocumentData,
  entryKey: string,
  fieldKey: string,
): string[] {
  return (data.entries?.[entryKey] ?? [])
    .map((row: any) => toIdString(row?.[fieldKey]))
    .filter((id: string | undefined): id is string => Boolean(id));
}

export function toEntryRows(
  ids: string[],
  fieldKey: string,
): Array<Record<string, string>> {
  return [
    ...new Set(
      ids
        .map((id) => toIdString(id))
        .filter((id: string | undefined): id is string => Boolean(id)),
    ),
  ].map((id) => ({ [fieldKey]: id }));
}

export async function getDocumentSchemaApi(key: string) {
  return requestClient.get<DocumentSchema>(`/documents/${key}/schema`);
}

export async function getDocumentApi(key: string, id: number | string) {
  return requestClient.get<DocumentData>(`/documents/${key}/${id}`);
}

export async function saveDocumentApi(
  key: string,
  data: Partial<DocumentData>,
) {
  return requestClient.post<{ id: string }>(`/documents/${key}`, data);
}

export async function updateDocumentApi(
  key: string,
  id: number | string,
  data: Partial<DocumentData>,
) {
  return requestClient.put<{ id: string }>(`/documents/${key}/${id}`, data);
}

export async function deleteDocumentApi(key: string, id: number | string) {
  return requestClient.delete(`/documents/${key}/${id}`);
}
