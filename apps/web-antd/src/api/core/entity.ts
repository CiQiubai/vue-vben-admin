import { i18n } from '@vben/locales';

import { requestClient } from '#/api/request';

export type LocaleStringValue =
  | null
  | Record<string, string>
  | string
  | undefined;

export interface EntityData {
  [key: string]: any;
  id: string;
}

const DEFAULT_LANGUAGE = 'zh-CN';

export function currentLanguage(): string {
  return i18n.global.locale.value || DEFAULT_LANGUAGE;
}

export function toLocaleString(value: string): Record<string, string> {
  return { [currentLanguage()]: value };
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
    value[currentLanguage()] ??
    value['zh-CN'] ??
    value['en-US'] ??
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
  if (value['zh-CN']) {
    result.push({ language: 'zh-CN', name: value['zh-CN'] });
  }
  if (value['en-US']) {
    result.push({ language: 'en-US', name: value['en-US'] });
  }
  return result;
}

export function toIdString(value: unknown): string | undefined {
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return toIdString((value as { id?: unknown }).id);
  }

  if (typeof value === 'string' && /^[1-9]\d*$/.test(value)) {
    return value;
  }

  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
    return String(value);
  }

  return undefined;
}

export function entryIds(
  data: EntityData,
  entryKey: string,
  fieldKey: string,
): string[] {
  const rows = Array.isArray(data[entryKey]) ? data[entryKey] : [];
  return rows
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

export async function getEntityApi(key: string, id: number | string) {
  return requestClient.get<EntityData>(`/dynamic-entities/${key}/${id}`);
}

export async function saveEntityApi(key: string, data: Partial<EntityData>) {
  return requestClient.post<{ id: string }>(`/dynamic-entities/${key}`, data);
}

export async function updateEntityApi(
  key: string,
  id: number | string,
  data: Partial<EntityData>,
) {
  return requestClient.put<{ id: string }>(
    `/dynamic-entities/${key}/${id}`,
    data,
  );
}

export async function deleteEntityApi(key: string, id: number | string) {
  return requestClient.delete(`/dynamic-entities/${key}/${id}`);
}
