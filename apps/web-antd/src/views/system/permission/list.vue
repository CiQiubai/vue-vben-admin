<script lang="ts" setup>
import type { VxeGridPropTypes } from '#/adapter/vxe-table';
import type { PermissionListItem } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getPermissionListApi } from '#/api';

import { resolvePermissionText } from './permission-schema';

defineOptions({ name: 'SystemPermissionList' });

const router = useRouter();

const [Grid] = useVbenVxeGrid<PermissionListItem>({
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
        field: 'name',
        formatter: ({ row }: { row: PermissionListItem }) =>
          resolvePermissionText(row.name, row.description, row.multilinguals)
            .name,
        title: $t('page.system.permission.name'),
      },
      {
        field: 'expression',
        title: $t('page.system.permission.expression'),
      },
      {
        field: 'description',
        formatter: ({ row }: { row: PermissionListItem }) =>
          resolvePermissionText(row.name, row.description, row.multilinguals)
            .description,
        title: $t('page.system.permission.description'),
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
          { page }: VxeGridPropTypes.ProxyAjaxQueryParams<PermissionListItem>,
          formValues: Record<string, any>,
        ) => {
          return await getPermissionListApi({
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
    <Grid :table-title="$t('page.system.permission.list')">
      <template #toolbar-tools>
        <Button
          v-access:code="'sys:permission:add'"
          type="primary"
          @click="router.push('/system/permission/create')"
        >
          <IconifyIcon icon="lucide:plus" class="mr-1 size-4" />
          {{ $t('page.system.permission.createTitle') }}
        </Button>
      </template>
      <template #action="{ row }">
        <Button
          size="small"
          type="link"
          @click="router.push(`/system/permission/view/${row.id}`)"
        >
          {{ $t('page.system.view') }}
        </Button>
        <Button
          v-access:code="'sys:permission:edit'"
          size="small"
          type="link"
          @click="router.push(`/system/permission/edit/${row.id}`)"
        >
          {{ $t('page.system.edit') }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
