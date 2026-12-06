import type { VbenFormSchema } from '#/adapter/form';

import { $t } from '@vben/locales';

import { getAllPermissionsApi } from '#/api';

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
      component: 'ApiSelect',
      componentProps: {
        api: getAllPermissionsApi,
        labelField: 'name',
        mode: 'multiple',
        numberToString: false,
        placeholder: $t('page.system.role.permissionsPlaceholder'),
        valueField: 'id',
      },
      fieldName: 'permissionIds',
      label: $t('page.system.role.permissions'),
      rules: 'selectRequired',
    },
  ];
}
