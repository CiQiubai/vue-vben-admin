import type { VbenFormSchema } from '#/adapter/form';

import { $t } from '@vben/locales';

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
