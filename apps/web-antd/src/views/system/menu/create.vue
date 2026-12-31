<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, Card, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createMenuApi,
  getAllPermissionsApi,
  getAllRolesApi,
  getMenuListApi,
} from '#/api';

import {
  buildParentOptions,
  createMenuFormSchema,
  toMenuPayload,
  toPermissionOptions,
  toRoleOptions,
} from './menu-schema';

defineOptions({ name: 'SystemMenuCreate' });

const router = useRouter();
const route = useRoute();
const submitting = ref(false);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    colon: true,
    componentProps: {
      class: 'w-full',
    },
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
  const [menus, roles, permissions] = await Promise.all([
    getMenuListApi(),
    getAllRolesApi(),
    getAllPermissionsApi(),
  ]);

  await formApi.updateSchema([
    {
      componentProps: { treeData: buildParentOptions(menus) },
      fieldName: 'parentId',
    },
    {
      componentProps: { options: toRoleOptions(roles) },
      fieldName: 'roleIds',
    },
    {
      componentProps: { options: toPermissionOptions(permissions) },
      fieldName: 'permissionIds',
    },
  ]);

  // 「新增下级」入口通过 query 传入父级 id，父级选项就绪后再回填。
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
  <Page :title="$t('page.system.menu.createTitle')">
    <Card>
      <Form>
        <template #default>
          <div
            class="col-span-full flex w-full items-center justify-end gap-3 self-center pb-4"
          >
            <Button @click="router.push('/system/menu')">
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
