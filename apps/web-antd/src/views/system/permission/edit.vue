<script lang="ts" setup>
import type { PermissionDetail, PermissionLanguageItem } from '#/api';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, Card, message, Spin } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getPermissionDetailApi, updatePermissionApi } from '#/api';

import {
  createPermissionFormSchema,
  currentPermissionLanguage,
  mergePermissionLanguage,
  resolvePermissionText,
} from './permission-schema';

defineOptions({ name: 'SystemPermissionEdit' });

const route = useRoute();
const router = useRouter();

const id = route.params.id as string;

const loading = ref(true);
const loadFailed = ref(false);
const submitting = ref(false);
const detail = ref<PermissionDetail>();
const multilinguals = ref<PermissionLanguageItem[]>([]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    // 名称与描述直接编辑当前界面语言的文案，基础名称/描述保持原值作为兜底。
    await updatePermissionApi({
      description: detail.value?.description,
      expression: values.expression,
      id: Number(id),
      multilinguals: mergePermissionLanguage(
        multilinguals.value,
        currentPermissionLanguage(),
        values.name,
        values.description,
      ),
      name: detail.value?.name ?? values.name,
    });
    message.success($t('page.system.permission.updateSuccess'));
    await router.push('/system/permission');
  },
  layout: 'horizontal',
  schema: createPermissionFormSchema('edit'),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    const loaded = await getPermissionDetailApi(id);
    detail.value = loaded;
    multilinguals.value = loaded.multilinguals ?? [];
    const localized = resolvePermissionText(
      loaded.name,
      loaded.description,
      multilinguals.value,
    );
    await formApi.setValues({
      description: localized.description,
      expression: loaded.expression,
      name: localized.name,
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
  <Page :title="$t('page.system.permission.editTitle')">
    <Card>
      <Alert
        v-if="loadFailed"
        show-icon
        type="error"
        :description="$t('page.system.notFound')"
        :message="$t('page.system.loadFailed')"
      />
      <Spin v-else :spinning="loading">
        <Form>
          <template #default>
            <div
              class="col-span-full flex w-full items-center justify-end gap-3 self-center pb-4"
            >
              <Button @click="router.push('/system/permission')">
                {{ $t('page.system.back') }}
              </Button>
              <Button
                type="primary"
                :disabled="loading"
                :loading="submitting"
                @click="handleSave"
              >
                {{ $t('page.system.save') }}
              </Button>
            </div>
          </template>
        </Form>
      </Spin>
      <div v-if="loadFailed" class="mt-2 flex items-center justify-end gap-3">
        <Button @click="router.push('/system/permission')">
          {{ $t('page.system.back') }}
        </Button>
      </div>
    </Card>
  </Page>
</template>
