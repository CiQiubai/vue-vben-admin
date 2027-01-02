import type {
  QueryEntityConfigItem,
  QueryLanguageName,
  UpdateQueryEntityConfig,
  UpdateQueryFieldConfig,
} from '#/api';

import { getCurrentLocale, SUPPORTED_LOCALES } from '#/locales';

export function currentQueryLanguage(): string {
  return getCurrentLocale();
}

export type LanguageValues = Record<string, string>;

export interface FieldFormState {
  defaultColumn: boolean;
  isKey: boolean;
  key: string;
  label: string;
  nameEditable: boolean;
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
    nameEditable: field.nameEditable,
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

/** 对比当前语言值与初始值，仅返回发生变化的受支持语言；无变化返回 undefined */
export function diffLanguagePayload(
  current: LanguageValues,
  initial: LanguageValues,
): QueryLanguageName[] | undefined {
  const changes: QueryLanguageName[] = [];
  for (const language of SUPPORTED_LOCALES) {
    const next = (current[language] ?? '').trim();
    const prev = (initial[language] ?? '').trim();
    if (next !== prev) {
      changes.push({ language, name: next });
    }
  }
  return changes.length > 0 ? changes : undefined;
}

/** 实体配置页增量提交：仅包含发生变化的实体名称与可编辑字段名称；无变更返回 null */
export function toEntityPayload(
  state: EntityFormState,
  initial: EntityFormState,
): null | UpdateQueryEntityConfig {
  const initialFields = new Map(
    initial.fields.map((field) => [field.key, field]),
  );

  const languages = diffLanguagePayload(state.names, initial.names);
  const fields: UpdateQueryFieldConfig[] = [];

  for (const field of state.fields) {
    if (!field.nameEditable) {
      continue;
    }

    const base = initialFields.get(field.key);
    const fieldLanguages = diffLanguagePayload(field.names, base?.names ?? {});
    if (fieldLanguages) {
      fields.push({ key: field.key, languages: fieldLanguages });
    }
  }

  if (!languages && fields.length === 0) {
    return null;
  }

  return {
    ...(fields.length > 0 ? { fields } : {}),
    ...(languages ? { languages } : {}),
  };
}

/** 列表配置页增量提交：仅包含发生变化的字段及其发生变化的属性；无变更返回 null */
export function toListConfigPayload(
  state: ListConfigFormState,
  initial: ListConfigFormState,
): null | UpdateQueryEntityConfig {
  const initialFields = new Map(
    initial.fields.map((field) => [field.key, field]),
  );

  const fields: UpdateQueryFieldConfig[] = [];

  for (const field of state.fields) {
    const base = initialFields.get(field.key);
    const patch: UpdateQueryFieldConfig = { key: field.key };
    let changed = false;

    if (!base || field.showInQuery !== base.showInQuery) {
      patch.showInQuery = field.showInQuery;
      changed = true;
    }

    if (!base || field.defaultColumn !== base.defaultColumn) {
      patch.defaultColumn = field.defaultColumn;
      changed = true;
    }

    if (field.nameEditable) {
      const fieldLanguages = diffLanguagePayload(
        field.names,
        base?.names ?? {},
      );
      if (fieldLanguages) {
        patch.languages = fieldLanguages;
        changed = true;
      }
    }

    if (changed) {
      fields.push(patch);
    }
  }

  return fields.length > 0 ? { fields } : null;
}
