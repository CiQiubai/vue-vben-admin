<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createPermissionApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import { createPermissionFormSchema } from './permission-schema';

defineOptions({ name: 'SystemPermissionCreate' });

const router = useRouter();
const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: { class: 'w-full' },
  },
  handleSubmit: async (values) => {
    await createPermissionApi({
      description: values.description,
      expression: values.expression,
      name: values.name,
    });
    message.success($t('page.system.permission.createSuccess'));
    await router.push('/system/permission');
  },
  layout: 'horizontal',
  schema: createPermissionFormSchema(),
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
    back-to="/system/permission"
    :submitting="submitting"
    :title="$t('page.system.permission.createTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
