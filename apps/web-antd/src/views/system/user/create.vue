<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, Card, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createUserApi } from '#/api';

import { createUserFormSchema } from './user-schema';

defineOptions({ name: 'SystemUserCreate' });

const router = useRouter();

const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    await createUserApi({
      email: values.email,
      nickName: values.nickName,
      password: values.password,
      roleIds: values.roleIds ?? [],
      userName: values.userName,
    });
    message.success($t('page.system.user.createSuccess'));
    await router.push('/system/user');
  },
  layout: 'horizontal',
  schema: createUserFormSchema('create'),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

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
</script>

<template>
  <Page :title="$t('page.system.user.createTitle')">
    <Card>
      <Form>
        <template #default>
          <div
            class="col-span-full flex w-full items-center justify-end gap-3 self-center pb-4"
          >
            <Button @click="router.push('/system/user')">
              {{ $t('page.system.back') }}
            </Button>
            <Button type="primary" :loading="submitting" @click="handleSave">
              {{ $t('page.system.save') }}
            </Button>
          </div>
        </template>
      </Form>
    </Card>
  </Page>
</template>
