<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getUserDetailApi, updateUserApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import { createUserFormSchema } from './user-schema';

defineOptions({ name: 'SystemUserEdit' });

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;

const loading = ref(true);
const loadFailed = ref(false);
const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: { class: 'w-full' },
  },
  handleSubmit: async (values) => {
    await updateUserApi({
      email: values.email,
      id: String(id),
      nickName: values.nickName,
      password: values.password,
      roleIds: values.roleIds ?? [],
    });
    message.success($t('page.system.user.updateSuccess'));
    await router.push('/system/user');
  },
  layout: 'horizontal',
  schema: createUserFormSchema('edit'),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    const detail = await getUserDetailApi(id);
    await formApi.setValues({
      email: detail.email,
      nickName: detail.nickName,
      roleIds: detail.roleIds,
      userName: detail.userName,
    });
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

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

onMounted(loadDetail);
</script>

<template>
  <SystemFormPage
    back-to="/system/user"
    :load-failed="loadFailed"
    :loading="loading"
    :submitting="submitting"
    :title="$t('page.system.user.editTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
