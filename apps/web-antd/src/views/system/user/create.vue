<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createUserApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import { createUserFormSchema } from './user-schema';

defineOptions({ name: 'SystemUserCreate' });

const router = useRouter();
const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: { class: 'w-full' },
  },
  handleSubmit: async (values) => {
    await createUserApi({
      email: values.email,
      nickName: values.nickName,
      password: values.password,
      roleIds: values.roleIds ?? [],
      userName: values.userName,
    });
    message.success($t('page.system.user.createSuccess'));
    await router.push('/system/user');
  },
  layout: 'horizontal',
  schema: createUserFormSchema('create'),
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
    back-to="/system/user"
    :submitting="submitting"
    :title="$t('page.system.user.createTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
