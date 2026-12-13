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
  defaultColumn: boolean;
  isKey: boolean;
  key: string;
  label: string;
  names: LanguageValues;
  /** 引用子列的父字段键；本体字段为空 */
  parentKey?: string;
  showInQuery: boolean;
  type: string;
}

export interface EntityFormState {
  /** 仅包含实体本身的字段，引用子列在列表配置中维护 */
  fields: FieldFormState[];
  names: LanguageValues;
}

export interface ListConfigFormState {
  fields: FieldFormState[];
}

function toLanguageValues(languages?: QueryLanguageName[]): LanguageValues {
  const values: LanguageValues = {};
  for (const item of languages ?? []) {
    values[item.language] = item.name;
  }
  return values;
}

function toFieldFormState(
  field: QueryEntityConfigItem['fields'][number],
): FieldFormState {
  return {
    defaultColumn: field.defaultColumn,
    isKey: field.isKey,
    key: field.key,
    label: field.label,
    names: toLanguageValues(field.languages),
    parentKey: field.parentKey,
    showInQuery: field.showInQuery,
    type: field.type,
  };
}

/** 列表项转实体配置表单值：只保留实体本身的字段 */
export function createEntityFormState(
  entity: QueryEntityConfigItem,
): EntityFormState {
  return {
    fields: entity.fields
      .filter((field) => !field.parentKey)
      .map((field) => toFieldFormState(field)),
    names: toLanguageValues(entity.languages),
  };
}

/** 列表项转列表配置表单值：包含引用子列 */
export function createListConfigFormState(
  entity: QueryEntityConfigItem,
): ListConfigFormState {
  return {
    fields: entity.fields.map(toFieldFormState),
  };
}

/** 语言值转请求体：只提交受支持语言，空白名称丢弃 */
export function toLanguagePayload(names: LanguageValues): QueryLanguageName[] {
  return QUERY_LANGUAGES.map(({ value }) => ({
    language: value,
    name: (names[value] ?? '').trim(),
  })).filter((item) => item.name.length > 0);
}

/** 实体配置页：只提交实体名称与字段名称 */
export function toEntityPayload(
  state: EntityFormState,
): UpdateQueryEntityConfig {
  return {
    fields: state.fields.map((field) => ({
      key: field.key,
      languages: toLanguagePayload(field.names),
    })),
    languages: toLanguagePayload(state.names),
  };
}

/** 列表配置：提交字段名称、显示在查询与列表默认显示 */
export function toListConfigPayload(
  state: ListConfigFormState,
): UpdateQueryEntityConfig {
  return {
    fields: state.fields.map((field) => ({
      defaultColumn: field.defaultColumn,
      key: field.key,
      languages: toLanguagePayload(field.names),
      showInQuery: field.showInQuery,
    })),
  };
}
