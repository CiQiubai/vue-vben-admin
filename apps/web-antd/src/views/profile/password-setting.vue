<script lang="ts" setup>
import { ref } from 'vue';

import { $t } from '@vben/locales';

import { Button, message } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { changePasswordApi } from '#/api';

const saving = ref(false);

const [PasswordForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 130,
  },
  handleSubmit: async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      message.warning($t('page.profile.passwordMismatch'));
      return;
    }

    await changePasswordApi({
      newPassword: values.newPassword,
      oldPassword: values.oldPassword,
    });
    message.success($t('page.profile.updatePasswordSuccess'));
    await formApi.reset();
  },
  layout: 'horizontal',
  schema: [
    {
      component: 'InputPassword',
      componentProps: {
        placeholder: $t('page.profile.oldPasswordPlaceholder'),
      },
      fieldName: 'oldPassword',
      label: $t('page.profile.oldPassword'),
      rules: 'required',
    },
    {
      component: 'InputPassword',
      componentProps: {
        placeholder: $t('page.profile.newPasswordPlaceholder'),
      },
      fieldName: 'newPassword',
      label: $t('page.profile.newPassword'),
      rules: z.string().min(6, {
        message: $t('page.profile.passwordLengthTip'),
      }),
    },
    {
      component: 'InputPassword',
      componentProps: {
        placeholder: $t('page.profile.confirmPasswordPlaceholder'),
      },
      fieldName: 'confirmPassword',
      label: $t('page.profile.confirmPassword'),
      rules: 'required',
    },
  ],
  showDefaultActions: false,
});

async function handleSave() {
  saving.value = true;
  try {
    await formApi.validateAndSubmit();
  } catch {
    // 接口错误提示由 errorMessageResponseInterceptor 统一处理
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div>
    <PasswordForm />
    <Button type="primary" class="mt-4" :loading="saving" @click="handleSave">
      {{ $t('page.profile.savePassword') }}
    </Button>
  </div>
</template>
