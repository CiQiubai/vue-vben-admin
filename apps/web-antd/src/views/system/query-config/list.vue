<script lang="ts" setup>
import type { QueryEntityConfigItem } from '#/api';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, message, Switch } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getQueryConfigEntitiesApi, saveQueryConfigEntityApi } from '#/api';
import ListConfigDialog from '#/components/advanced-query/ListConfigDialog.vue';

defineOptions({ name: 'SystemQueryConfig' });

const router = useRouter();

const listConfigOpen = ref(false);
const listConfigEntityKey = ref('');

const [Grid, gridApi] = useVbenVxeGrid<QueryEntityConfigItem>({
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
        width: 200,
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

function openListConfig(row: QueryEntityConfigItem) {
  listConfigEntityKey.value = row.entityKey;
  listConfigOpen.value = true;
}

async function onListConfigSaved() {
  await gridApi.query();
}

async function toggleShowInQuery(row: QueryEntityConfigItem, checked: boolean) {
  if (row.showInQuery === checked) {
    return;
  }

  row.showInQuery = checked;
  try {
    await saveQueryConfigEntityApi(row.entityKey, { showInQuery: checked });
    message.success($t('page.system.queryConfig.saveSuccess'));
    await gridApi.query();
  } catch {
    row.showInQuery = !checked;
  }
}
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="$t('page.system.queryConfig.list')">
      <template #entity="{ row }">
        <span class="font-medium">{{ row.label }}</span>
      </template>

      <template #fieldCount="{ row }">
        {{ row.fields.filter((field) => !field.parentKey).length }}
      </template>

      <template #showInQuery="{ row }">
        <Switch
          :checked="row.showInQuery"
          size="small"
          @change="(checked) => toggleShowInQuery(row, Boolean(checked))"
        />
      </template>

      <template #action="{ row }">
        <Button size="small" type="link" @click="openEntity(row)">
          {{ $t('page.system.queryConfig.configure') }}
        </Button>
        <Button size="small" type="link" @click="openListConfig(row)">
          {{ $t('page.advancedQuery.listConfig') }}
        </Button>
      </template>
    </Grid>

    <ListConfigDialog
      v-model:open="listConfigOpen"
      :entity-key="listConfigEntityKey"
      @saved="onListConfigSaved"
    />
  </Page>
</template>
