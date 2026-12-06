<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createMenuApi, getMenuListApi } from '#/api';

import {
  buildParentOptions,
  createMenuFormSchema,
  toMenuPayload,
} from './menu-schema';

defineOptions({ name: 'SystemMenuCreate' });

const router = useRouter();
const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    await createMenuApi(toMenuPayload(values));
    message.success($t('page.system.menu.createSuccess'));
    await router.push('/system/menu');
  },
  layout: 'vertical',
  schema: createMenuFormSchema([]),
  showDefaultActions: false,
});

async function loadParentOptions() {
  const menus = await getMenuListApi();
  await formApi.updateSchema([
    {
      componentProps: { treeData: buildParentOptions(menus) },
      fieldName: 'parentId',
    },
  ]);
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

onMounted(loadParentOptions);
</script>

<template>
  <Page :title="$t('page.system.menu.createTitle')">
    <Form />
    <div class="mt-4 flex gap-2">
      <Button type="primary" :loading="submitting" @click="handleSave">
        {{ $t('page.system.save') }}
      </Button>
      <Button @click="router.push('/system/menu')">
        {{ $t('page.system.back') }}
      </Button>
    </div>
  </Page>
</template>
