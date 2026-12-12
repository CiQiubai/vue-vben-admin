<script lang="ts" setup>
import type { QueryEntityConfigItem } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Switch } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getQueryConfigEntitiesApi } from '#/api';

defineOptions({ name: 'SystemQueryConfig' });

const router = useRouter();

const [Grid] = useVbenVxeGrid<QueryEntityConfigItem>({
  gridOptions: {
    columns: [
      {
        field: 'label',
        fixed: 'left',
        minWidth: 200,
        slots: { default: 'entity' },
        title: $t('page.system.queryConfig.entityName'),
      },
      {
        field: 'entityKey',
        title: $t('page.system.queryConfig.entityKey'),
        width: 160,
      },
      {
        align: 'center',
        field: 'fields',
        slots: { default: 'fieldCount' },
        title: $t('page.system.queryConfig.fieldCount'),
        width: 100,
      },
      {
        align: 'center',
        field: 'showInQuery',
        slots: { default: 'showInQuery' },
        title: $t('page.system.queryConfig.showInQuery'),
        width: 120,
      },
      {
        align: 'center',
        fixed: 'right',
        slots: { default: 'action' },
        title: $t('page.system.action'),
        width: 120,
      },
    ],
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async () => await getQueryConfigEntitiesApi(),
      },
    },
    rowConfig: { keyField: 'entityKey' },
    toolbarConfig: {
      custom: true,
      export: false,
      refresh: true,
      zoom: true,
    },
  },
});

function openEntity(row: QueryEntityConfigItem) {
  router.push(`/system/query-config/entity/${row.entityKey}`);
}

function openRoleConfig() {
  router.push('/system/query-config/role');
}
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="$t('page.system.queryConfig.list')">
      <template #toolbar-tools>
        <Button type="primary" @click="openRoleConfig">
          <IconifyIcon icon="lucide:shield-check" class="mr-1 size-4" />
          {{ $t('page.system.queryConfig.roleConfig') }}
        </Button>
      </template>

      <template #entity="{ row }">
        <span class="font-medium">{{ row.label }}</span>
      </template>

      <template #fieldCount="{ row }">
        {{ row.fields.length }}
      </template>

      <template #showInQuery="{ row }">
        <Switch :checked="row.showInQuery" disabled size="small" />
      </template>

      <template #action="{ row }">
        <Button size="small" type="link" @click="openEntity(row)">
          {{ $t('page.system.queryConfig.configure') }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
