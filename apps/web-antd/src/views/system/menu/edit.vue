<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getMenuDetailApi, getMenuListApi, updateMenuApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import {
  buildParentOptions,
  createMenuFormSchema,
  toMenuFormValues,
  toMenuPayload,
} from './menu-schema';

defineOptions({ name: 'SystemMenuEdit' });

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
    formItemClass: 'col-span-1',
  },
  handleSubmit: async (values) => {
    await updateMenuApi({ ...toMenuPayload(values), id: String(id) });
    message.success($t('page.system.menu.updateSuccess'));
    await router.push('/system/menu');
  },
  layout: 'horizontal',
  schema: createMenuFormSchema([]),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    const [detail, menus] = await Promise.all([
      getMenuDetailApi(id),
      getMenuListApi(),
    ]);
    await formApi.updateSchema([
      {
        componentProps: {
          treeData: buildParentOptions(menus, String(id)),
        },
        fieldName: 'parentId',
      },
    ]);
    await formApi.setValues(toMenuFormValues(detail));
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
    back-to="/system/menu"
    :load-failed="loadFailed"
    :loading="loading"
    :submitting="submitting"
    :title="$t('page.system.menu.editTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
