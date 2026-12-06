<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createRoleApi } from '#/api';

import { createRoleFormSchema } from './role-schema';

defineOptions({ name: 'SystemRoleCreate' });

const router = useRouter();

const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    await createRoleApi({
      name: values.name,
      permissionIds: values.permissionIds ?? [],
    });
    message.success($t('page.system.role.createSuccess'));
    await router.push('/system/role');
  },
  layout: 'vertical',
  schema: createRoleFormSchema('create'),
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
  <Page :title="$t('page.system.role.createTitle')">
    <Form />
    <div class="mt-4 flex gap-2">
      <Button type="primary" :loading="submitting" @click="handleSave">
        {{ $t('page.system.save') }}
      </Button>
      <Button @click="router.push('/system/role')">
        {{ $t('page.system.back') }}
      </Button>
    </div>
  </Page>
</template>
