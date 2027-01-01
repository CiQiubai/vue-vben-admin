<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getPermissionDetailApi, updatePermissionApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import { createPermissionFormSchema } from './permission-schema';

defineOptions({ name: 'SystemPermissionEdit' });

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
    await updatePermissionApi({
      description: values.description,
      expression: values.expression,
      id: String(id),
      name: values.name,
    });
    message.success($t('page.system.permission.updateSuccess'));
    await router.push('/system/permission');
  },
  layout: 'horizontal',
  schema: createPermissionFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    const loaded = await getPermissionDetailApi(id);
    await formApi.setValues({
      description: loaded.description,
      expression: loaded.expression,
      name: loaded.name,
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
    back-to="/system/permission"
    :load-failed="loadFailed"
    :loading="loading"
    :submitting="submitting"
    :title="$t('page.system.permission.editTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
