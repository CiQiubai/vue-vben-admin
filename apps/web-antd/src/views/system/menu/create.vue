<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createMenuApi, getMenuListApi } from '#/api';

import SystemFormPage from '../shared/SystemFormPage.vue';
import {
  buildParentOptions,
  createMenuFormSchema,
  toMenuPayload,
} from './menu-schema';

defineOptions({ name: 'SystemMenuCreate' });

const router = useRouter();
const route = useRoute();
const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: { class: 'w-full' },
    formItemClass: 'col-span-1',
  },
  handleSubmit: async (values) => {
    await createMenuApi(toMenuPayload(values));
    message.success($t('page.system.menu.createSuccess'));
    await router.push('/system/menu');
  },
  layout: 'horizontal',
  schema: createMenuFormSchema([]),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function loadOptions() {
  const menus = await getMenuListApi();

  await formApi.updateSchema([
    {
      componentProps: { treeData: buildParentOptions(menus) },
      fieldName: 'parentId',
    },
  ]);

  const parentId = route.query.parentId;
  if (typeof parentId === 'string' && /^[1-9]\d*$/.test(parentId)) {
    await formApi.setValues({ parentId });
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

onMounted(loadOptions);
</script>

<template>
  <SystemFormPage
    back-to="/system/menu"
    :submitting="submitting"
    :title="$t('page.system.menu.createTitle')"
    @save="handleSave"
  >
    <Form />
  </SystemFormPage>
</template>
