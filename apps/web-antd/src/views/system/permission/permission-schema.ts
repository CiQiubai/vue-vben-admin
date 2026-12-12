import type { VbenFormSchema } from '#/adapter/form';
import type { PermissionLanguageItem } from '#/api';

import { $t, i18n } from '@vben/locales';

import { normalizeLanguage, resolveLanguageText } from '../language';

/**
 * 权限表单：名称与描述直接编辑当前界面语言的文案，切换界面语言即可编辑其他语言。
 */
export function createPermissionFormSchema(
  _mode: 'create' | 'edit',
): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.permission.namePlaceholder'),
      },
      fieldName: 'name',
      label: $t('page.system.permission.name'),
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.permission.expressionPlaceholder'),
      },
      fieldName: 'expression',
      label: $t('page.system.permission.expression'),
      rules: 'required',
    },
    {
      component: 'Textarea',
      componentProps: {
        placeholder: $t('page.system.permission.descriptionPlaceholder'),
        rows: 3,
      },
      fieldName: 'description',
      formItemClass: 'col-span-full',
      label: $t('page.system.permission.description'),
    },
  ];
}

/** 当前界面语言对应的受支持语言标记。 */
export function currentPermissionLanguage(): string | undefined {
  return normalizeLanguage(i18n.global.locale.value);
}

/**
 * 把当前语言的表单值合并进多语言文案：只覆盖该语言，其余语言保持不变；
 * 名称为空表示移除该语言的文案。
 */
export function mergePermissionLanguage(
  items: PermissionLanguageItem[] | undefined,
  language: string | undefined,
  name: unknown,
  description: unknown,
): PermissionLanguageItem[] {
  const others = (items ?? []).filter(
    (item) => !language || normalizeLanguage(item.language) !== language,
  );

  if (!language) {
    return others;
  }

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const trimmedDescription =
    typeof description === 'string' ? description.trim() : '';

  if (!trimmedName) {
    return others;
  }

  return [
    ...others,
    {
      description: trimmedDescription || undefined,
      language,
      name: trimmedName,
    },
  ].toSorted((left, right) => left.language.localeCompare(right.language));
}

/**
 * 按当前界面语言解析权限名称与描述，未命中时回退到基础文案。
 */
export function resolvePermissionText(
  name: null | string | undefined,
  description: null | string | undefined,
  multilinguals: PermissionLanguageItem[] | undefined,
): { description: string; name: string } {
  return {
    description: resolveLanguageText(description, multilinguals, 'description'),
    name: resolveLanguageText(name, multilinguals, 'name'),
  };
}
