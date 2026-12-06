<script lang="ts" setup>
import type { VxeGridPropTypes } from '#/adapter/vxe-table';
import type { RoleListItem } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getRoleListApi } from '#/api';

defineOptions({ name: 'SystemRoleList' });

const router = useRouter();

const [Grid] = useVbenVxeGrid<RoleListItem>({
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
        title: $t('page.system.role.name'),
      },
      {
        field: 'permissionCount',
        title: $t('page.system.role.permissionCount'),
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
          { page }: VxeGridPropTypes.ProxyAjaxQueryParams<RoleListItem>,
          formValues: Record<string, any>,
        ) => {
          return await getRoleListApi({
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
    <Grid :table-title="$t('page.system.role.list')">
      <template #toolbar-tools>
        <Button
          v-access:code="'sys:role:add'"
          type="primary"
          @click="router.push('/system/role/create')"
        >
          <IconifyIcon icon="lucide:plus" class="mr-1 size-4" />
          {{ $t('page.system.role.createTitle') }}
        </Button>
      </template>
      <template #action="{ row }">
        <Button
          size="small"
          type="link"
          @click="router.push(`/system/role/view/${row.id}`)"
        >
          {{ $t('page.system.view') }}
        </Button>
        <Button
          v-access:code="'sys:role:edit'"
          size="small"
          type="link"
          @click="router.push(`/system/role/edit/${row.id}`)"
        >
          {{ $t('page.system.edit') }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
