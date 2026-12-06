<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, message, Spin } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getMenuDetailApi, getMenuListApi, updateMenuApi } from '#/api';

import {
  buildParentOptions,
  createMenuFormSchema,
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
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    await updateMenuApi({ ...toMenuPayload(values), id: Number(id) });
    message.success($t('page.system.menu.updateSuccess'));
    await router.push('/system/menu');
  },
  layout: 'vertical',
  schema: createMenuFormSchema([]),
  showDefaultActions: false,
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
          treeData: buildParentOptions(menus, Number(id)),
        },
        fieldName: 'parentId',
      },
    ]);
    await formApi.setValues({ ...detail });
  } catch {
    // 详情加载失败（如 id 不存在）时展示兜底提示，避免白屏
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
  <Page :title="$t('page.system.menu.editTitle')">
    <template v-if="loadFailed">
      <Alert
        show-icon
        type="error"
        :description="$t('page.system.notFound')"
        :message="$t('page.system.loadFailed')"
      />
      <div class="mt-4 flex gap-2">
        <Button @click="router.push('/system/menu')">
          {{ $t('page.system.back') }}
        </Button>
      </div>
    </template>
    <template v-else>
      <Spin :spinning="loading">
        <Form />
      </Spin>
      <div class="mt-4 flex gap-2">
        <Button
          type="primary"
          :disabled="loading"
          :loading="submitting"
          @click="handleSave"
        >
          {{ $t('page.system.save') }}
        </Button>
        <Button @click="router.push('/system/menu')">
          {{ $t('page.system.back') }}
        </Button>
      </div>
    </template>
  </Page>
</template>
