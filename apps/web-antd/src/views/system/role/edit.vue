<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getRoleDetailApi, updateRoleApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import { createRoleFormSchema } from './role-schema';

defineOptions({ name: 'SystemRoleEdit' });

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
    await updateRoleApi({
      id: String(id),
      name: values.name,
      permissionIds: values.permissionIds ?? [],
    });
    message.success($t('page.system.role.updateSuccess'));
    await router.push('/system/role');
  },
  layout: 'horizontal',
  schema: createRoleFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    const detail = await getRoleDetailApi(id);
    await formApi.setValues({
      name: detail.name,
      permissionIds: detail.permissionIds,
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
    back-to="/system/role"
    :load-failed="loadFailed"
    :loading="loading"
    :submitting="submitting"
    :title="$t('page.system.role.editTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
