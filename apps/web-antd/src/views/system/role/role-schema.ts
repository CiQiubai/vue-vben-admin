import type { VbenFormSchema } from '#/adapter/form';

import { $t } from '@vben/locales';

import { getAllPermissionsApi } from '#/api';

import { resolveLanguageText } from '../language';

/**
 * 权限下拉数据：名称按当前界面语言解析，未命中时回退到基础名称。
 */
async function loadPermissionOptions() {
  const permissions = await getAllPermissionsApi();
  return permissions.map((permission) => ({
    ...permission,
    name: resolveLanguageText(
      permission.name,
      permission.multilinguals,
      'name',
    ),
  }));
}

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
        api: loadPermissionOptions,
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
