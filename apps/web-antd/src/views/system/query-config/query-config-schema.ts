import type {
  QueryEntityConfigItem,
  QueryLanguageName,
  UpdateQueryEntityConfig,
} from '#/api';

import { i18n } from '@vben/locales';

import { normalizeLanguage } from '../language';

/**
 * 支持的语言，需与后端 SupportedLanguages 保持一致。
 */
export const QUERY_LANGUAGES = [
  { label: '简体中文', value: 'zh-CN' },
  { label: 'English', value: 'en-US' },
] as const;

/** 当前界面语言对应的受支持语言，未命中时回退到第一个受支持语言。 */
export function currentQueryLanguage(): string {
  return (
    normalizeLanguage(i18n.global.locale.value) ?? QUERY_LANGUAGES[0].value
  );
}

export type LanguageValues = Record<string, string>;

export interface FieldFormState {
  isKey: boolean;
  key: string;
  label: string;
  names: LanguageValues;
  showInQuery: boolean;
  type: string;
}

export interface EntityFormState {
  fields: FieldFormState[];
  names: LanguageValues;
  showInQuery: boolean;
}

function toLanguageValues(languages?: QueryLanguageName[]): LanguageValues {
  const values: LanguageValues = {};
  for (const item of languages ?? []) {
    values[item.language] = item.name;
  }
  return values;
}

/** 列表项转抽屉表单值 */
export function createEntityFormState(
  entity: QueryEntityConfigItem,
): EntityFormState {
  return {
    fields: entity.fields.map((field) => ({
      isKey: field.isKey,
      key: field.key,
      label: field.label,
      names: toLanguageValues(field.languages),
      showInQuery: field.showInQuery,
      type: field.type,
    })),
    names: toLanguageValues(entity.languages),
    showInQuery: entity.showInQuery,
  };
}

/** 语言值转请求体：只提交受支持语言，空白名称丢弃 */
export function toLanguagePayload(names: LanguageValues): QueryLanguageName[] {
  return QUERY_LANGUAGES.map(({ value }) => ({
    language: value,
    name: (names[value] ?? '').trim(),
  })).filter((item) => item.name.length > 0);
}

/** 抽屉表单值转请求体 */
export function toEntityPayload(
  state: EntityFormState,
): UpdateQueryEntityConfig {
  return {
    fields: state.fields.map((field) => ({
      key: field.key,
      languages: toLanguagePayload(field.names),
      showInQuery: field.showInQuery,
    })),
    languages: toLanguagePayload(state.names),
    showInQuery: state.showInQuery,
  };
}
