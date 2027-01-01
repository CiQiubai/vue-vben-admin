import { requestClient } from '#/api/request';
import { getCurrentLocale, SUPPORTED_LOCALES } from '#/locales';

export type LocaleStringValue =
  | null
  | Record<string, string>
  | string
  | undefined;

export interface EntityData {
  [key: string]: any;
  id: string;
}

export function currentLanguage(): string {
  return getCurrentLocale();
}

export function toLocaleString(value: string): Record<string, string> {
  return { [getCurrentLocale()]: value };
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

  const active = getCurrentLocale();
  if (value[active]) {
    return value[active];
  }

  for (const locale of SUPPORTED_LOCALES) {
    if (value[locale]) {
      return value[locale];
    }
  }

  return (
    Object.values(value).find((item) => typeof item === 'string' && item) ??
    fallback
  );
}

/**
 * 统一归一化单个实体 ID（支持字符串、数值或基础资料 `{ id }` 对象）。
 */
export function normalizeId(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value === 'object' && 'id' in value) {
    return normalizeId((value as { id?: unknown }).id);
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? String(value) : undefined;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  return undefined;
}

/**
 * 统一归一化并去重 ID 列表。
 */
export function normalizeIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    const id = normalizeId(item);
    if (id && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

/**
 * 从多选基础资料对象数组中提取展示标签（支持本地化对象与回退字段）。
 */
export function basedataLabels(
  value: unknown,
  labelField: string,
  fallbackField?: string,
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const labels: string[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      continue;
    }

    const record = item as Record<string, any>;
    const fallback = fallbackField
      ? resolveLocaleText(record[fallbackField])
      : '';
    const label = resolveLocaleText(record[labelField], fallback);
    if (label) {
      labels.push(label);
    }
  }
  return labels;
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
