<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, Card, message, Spin } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getUserDetailApi, updateUserApi } from '#/api';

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
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    await updateUserApi({
      email: values.email,
      id: Number(id),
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
  <Page :title="$t('page.system.user.editTitle')">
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
              <Button @click="router.push('/system/user')">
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
        <Button @click="router.push('/system/user')">
          {{ $t('page.system.back') }}
        </Button>
      </div>
    </Card>
  </Page>
</template>
