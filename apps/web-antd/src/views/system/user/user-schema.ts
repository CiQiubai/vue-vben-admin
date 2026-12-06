import type { VbenFormSchema } from '#/adapter/form';

import { $t } from '@vben/locales';

import { z } from '#/adapter/form';
import { getAllRolesApi } from '#/api';

export function createUserFormSchema(
  mode: 'create' | 'edit',
): VbenFormSchema[] {
  const isEdit = mode === 'edit';

  return [
    {
      component: 'Input',
      componentProps: isEdit
        ? {
            disabled: true,
            placeholder: $t('page.system.user.userNameReadonly'),
          }
        : {
            placeholder: $t('page.system.user.userNamePlaceholder'),
          },
      fieldName: 'userName',
      label: $t('page.system.user.userName'),
      rules: isEdit ? undefined : 'required',
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.user.nickNamePlaceholder'),
      },
      fieldName: 'nickName',
      label: $t('page.system.user.nickName'),
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.user.emailPlaceholder'),
      },
      fieldName: 'email',
      label: $t('page.system.user.email'),
      rules: z
        .string()
        .min(1, { message: $t('page.system.user.emailPlaceholder') })
        .email($t('page.system.user.emailInvalid')),
    },
    {
      component: 'InputPassword',
      componentProps: {
        placeholder: isEdit
          ? $t('page.system.user.passwordKeepTip')
          : $t('page.system.user.passwordPlaceholder'),
      },
      fieldName: 'password',
      label: $t('page.system.user.password'),
      rules: isEdit
        ? undefined
        : z.string().min(6, {
            message: $t('page.system.user.passwordLengthTip'),
          }),
    },
    {
      component: 'ApiSelect',
      componentProps: {
        api: getAllRolesApi,
        labelField: 'name',
        mode: 'multiple',
        numberToString: false,
        placeholder: $t('page.system.user.rolesPlaceholder'),
        valueField: 'id',
      },
      fieldName: 'roleIds',
      label: $t('page.system.user.roles'),
      rules: 'selectRequired',
    },
  ];
}
