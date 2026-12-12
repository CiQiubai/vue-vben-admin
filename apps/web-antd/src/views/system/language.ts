import { i18n } from '@vben/locales';

/**
 * 支持的多语言标记，需与后端 SupportedLanguages 保持一致。
 */
export const SYSTEM_LANGUAGES = ['zh-CN', 'en-US'] as const;

/**
 * 多语言文案的通用结构：每种语言一条，可同时承载名称与描述。
 */
export interface LanguageText {
  description?: null | string;
  language: string;
  name?: null | string;
}

/**
 * 把 Accept-Language 或语言标记归一化为受支持的语言，未命中返回 undefined。
 */
export function normalizeLanguage(language?: string): string | undefined {
  if (!language) {
    return undefined;
  }

  for (const tag of language.split(/[,;]/)) {
    const value = tag.trim().toLowerCase();
    if (!value) {
      continue;
    }
    const hit = SYSTEM_LANGUAGES.find((item) => {
      const target = item.toLowerCase();
      return value === target || value.split('-')[0] === target.split('-')[0];
    });
    if (hit) {
      return hit;
    }
  }

  return undefined;
}

/** 语言下拉选项，语言名用其母语书写，便于任何界面语言下识别 */
export function languageOptions(): { label: string; value: string }[] {
  return [
    { label: '简体中文', value: 'zh-CN' },
    { label: 'English', value: 'en-US' },
  ];
}

/**
 * 按语言解析多语言文案：命中当前语言且非空时优先展示，否则回退到基础文案。
 */
export function resolveLanguageText(
  base: null | string | undefined,
  multilinguals: LanguageText[] | undefined,
  key: 'description' | 'name',
  language: string = i18n.global.locale.value,
): string {
  const target = normalizeLanguage(language);
  if (target) {
    const hit = multilinguals?.find(
      (item) => normalizeLanguage(item.language) === target,
    );
    const value = hit?.[key]?.trim();
    if (value) {
      return value;
    }
  }

  return base?.trim() ?? '';
}
