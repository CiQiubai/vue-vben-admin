<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, message, Spin } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getRoleDetailApi, updateRoleApi } from '#/api';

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
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    await updateRoleApi({
      id: Number(id),
      name: values.name,
      permissionIds: values.permissionIds ?? [],
    });
    message.success($t('page.system.role.updateSuccess'));
    await router.push('/system/role');
  },
  layout: 'vertical',
  schema: createRoleFormSchema('edit'),
  showDefaultActions: false,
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
  <Page :title="$t('page.system.role.editTitle')">
    <template v-if="loadFailed">
      <Alert
        show-icon
        type="error"
        :description="$t('page.system.notFound')"
        :message="$t('page.system.loadFailed')"
      />
      <div class="mt-4 flex gap-2">
        <Button @click="router.push('/system/role')">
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
        <Button @click="router.push('/system/role')">
          {{ $t('page.system.back') }}
        </Button>
      </div>
    </template>
  </Page>
</template>
