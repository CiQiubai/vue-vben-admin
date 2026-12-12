<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, Card, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createPermissionApi } from '#/api';

import {
  createPermissionFormSchema,
  currentPermissionLanguage,
  mergePermissionLanguage,
} from './permission-schema';

defineOptions({ name: 'SystemPermissionCreate' });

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
    await createPermissionApi({
      description: values.description,
      expression: values.expression,
      multilinguals: mergePermissionLanguage(
        undefined,
        currentPermissionLanguage(),
        values.name,
        values.description,
      ),
      name: values.name,
    });
    message.success($t('page.system.permission.createSuccess'));
    await router.push('/system/permission');
  },
  layout: 'horizontal',
  schema: createPermissionFormSchema('create'),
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
  <Page :title="$t('page.system.permission.createTitle')">
    <Card>
      <Form>
        <template #default>
          <div
            class="col-span-full flex w-full items-center justify-end gap-3 self-center pb-4"
          >
            <Button @click="router.push('/system/permission')">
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
