import type { VbenFormSchema } from '#/adapter/form';

import { $t } from '@vben/locales';

export function createRoleFormSchema(
  _mode: 'create' | 'edit',
): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.role.namePlaceholder'),
      },
      fieldName: 'name',
      label: $t('page.system.role.name'),
      rules: 'required',
    },
    {
      component: 'MultiBaseData',
      componentProps: {
        codeField: 'expression',
        displayFormat: 'code-name',
        entity: 'permission',
        labelField: 'name',
        placeholder: $t('page.system.role.permissionsPlaceholder'),
      },
      fieldName: 'permissionIds',
      label: $t('page.system.role.permissions'),
      rules: 'selectRequired',
    },
  ];
}
