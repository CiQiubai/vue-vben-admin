<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createPermissionApi } from '#/api';

import { createPermissionFormSchema } from './permission-schema';

defineOptions({ name: 'SystemPermissionCreate' });

const router = useRouter();

const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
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
  layout: 'vertical',
  schema: createPermissionFormSchema('create'),
  showDefaultActions: false,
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
  <Page :title="$t('page.system.permission.createTitle')">
    <Form />
    <div class="mt-4 flex gap-2">
      <Button type="primary" :loading="submitting" @click="handleSave">
        {{ $t('page.system.save') }}
      </Button>
      <Button @click="router.push('/system/permission')">
        {{ $t('page.system.back') }}
      </Button>
    </div>
  </Page>
</template>
