<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createRoleApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import { createRoleFormSchema } from './role-schema';

defineOptions({ name: 'SystemRoleCreate' });

const router = useRouter();
const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: { class: 'w-full' },
  },
  handleSubmit: async (values) => {
    await createRoleApi({
      name: values.name,
      permissionIds: values.permissionIds ?? [],
    });
    message.success($t('page.system.role.createSuccess'));
    await router.push('/system/role');
  },
  layout: 'horizontal',
  schema: createRoleFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function handleSave() {
  submitting.value = true;
  try {
    await formApi.validateAndSubmit();
  } catch {
    // 接口错误提示由 errorMessageResponseInterceptor 统一处理
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <SystemFormPage
    back-to="/system/role"
    :submitting="submitting"
    :title="$t('page.system.role.createTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
