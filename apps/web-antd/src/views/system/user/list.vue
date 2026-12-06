<script lang="ts" setup>
import type { VxeGridPropTypes } from '#/adapter/vxe-table';
import type { UserListItem } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getUserListApi } from '#/api';

defineOptions({ name: 'SystemUserList' });

const router = useRouter();

const [Grid] = useVbenVxeGrid<UserListItem>({
  formOptions: {
    schema: [
      {
        component: 'Input',
        componentProps: {
          placeholder: $t('page.system.keywordPlaceholder'),
        },
        fieldName: 'keyword',
        label: $t('page.system.keyword'),
      },
    ],
  },
  gridOptions: {
    columns: [
      {
        field: 'userName',
        title: $t('page.system.user.userName'),
      },
      {
        field: 'nickName',
        title: $t('page.system.user.nickName'),
      },
      {
        field: 'email',
        title: $t('page.system.user.email'),
      },
      {
        field: 'roles',
        slots: { default: 'roles' },
        title: $t('page.system.user.roles'),
      },
      {
        slots: { default: 'action' },
        title: $t('page.system.action'),
        width: 140,
      },
    ],
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async (
          { page }: VxeGridPropTypes.ProxyAjaxQueryParams<UserListItem>,
          formValues: Record<string, any>,
        ) => {
          return await getUserListApi({
            keyword: formValues?.keyword,
            page: page.currentPage,
            pageSize: page.pageSize,
          });
        },
      },
    },
    rowConfig: { keyField: 'id' },
    toolbarConfig: {
      custom: true,
      export: false,
      refresh: true,
      search: true,
      zoom: true,
    },
  },
});
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="$t('page.system.user.list')">
      <template #toolbar-tools>
        <Button
          v-access:code="'sys:user:add'"
          type="primary"
          @click="router.push('/system/user/create')"
        >
          <IconifyIcon icon="lucide:plus" class="mr-1 size-4" />
          {{ $t('page.system.user.createTitle') }}
        </Button>
      </template>
      <template #roles="{ row }">
        <Tag v-for="role in row.roles" :key="role" color="blue">
          {{ role }}
        </Tag>
      </template>
      <template #action="{ row }">
        <Button
          size="small"
          type="link"
          @click="router.push(`/system/user/view/${row.id}`)"
        >
          {{ $t('page.system.view') }}
        </Button>
        <Button
          v-access:code="'sys:user:edit'"
          size="small"
          type="link"
          @click="router.push(`/system/user/edit/${row.id}`)"
        >
          {{ $t('page.system.edit') }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
