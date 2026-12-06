<script lang="ts" setup>
import type { MenuListItem } from '#/api';

import { onMounted } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Button, message, Modal, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteMenuApi, getMenuListApi } from '#/api';

defineOptions({ name: 'SystemMenuList' });

const router = useRouter();

const [Grid, gridApi] = useVbenVxeGrid<MenuListItem>({
  gridOptions: {
    columns: [
      {
        field: 'title',
        minWidth: 220,
        title: $t('page.system.menu.menuTitle'),
        treeNode: true,
      },
      {
        field: 'name',
        title: $t('page.system.menu.routeName'),
        width: 180,
      },
      {
        field: 'path',
        minWidth: 200,
        title: $t('page.system.menu.routePath'),
      },
      {
        field: 'component',
        minWidth: 200,
        title: $t('page.system.menu.component'),
      },
      {
        field: 'icon',
        title: $t('page.system.menu.icon'),
        width: 160,
      },
      {
        field: 'sort',
        title: $t('page.system.menu.sort'),
        width: 80,
      },
      {
        field: 'status',
        slots: { default: 'status' },
        title: $t('page.system.menu.status'),
        width: 100,
      },
      {
        slots: { default: 'action' },
        title: $t('page.system.action'),
        width: 150,
      },
    ],
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'id' },
    treeConfig: { childrenField: 'children', rowField: 'id', transform: false },
  },
});

async function loadData() {
  gridApi.setLoading(true);
  try {
    gridApi.setGridOptions({ data: await getMenuListApi() });
  } finally {
    gridApi.setLoading(false);
  }
}

function handleDelete(row: MenuListItem) {
  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('page.system.menu.deleteConfirm', [row.title]),
    okText: $t('common.confirm'),
    onOk: async () => {
      await deleteMenuApi(row.id);
      message.success($t('page.system.menu.deleteSuccess'));
      await loadData();
    },
    title: $t('common.confirm-title'),
  });
}

onMounted(loadData);
</script>

<template>
  <Page auto-content-height>
    <Grid>
      <template #toolbar-tools>
        <Button
          v-access:code="'sys:menu:add'"
          type="primary"
          @click="router.push('/system/menu/create')"
        >
          {{ $t('page.system.add') }}
        </Button>
      </template>
      <template #status="{ row }">
        <Tag :color="row.status ? 'green' : 'default'">
          {{ row.status ? $t('common.enabled') : $t('common.disabled') }}
        </Tag>
      </template>
      <template #action="{ row }">
        <Button
          v-access:code="'sys:menu:edit'"
          size="small"
          type="link"
          @click="router.push(`/system/menu/edit/${row.id}`)"
        >
          {{ $t('page.system.edit') }}
        </Button>
        <Button
          v-access:code="'sys:menu:delete'"
          danger
          size="small"
          type="link"
          @click="handleDelete(row)"
        >
          {{ $t('page.system.delete') }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
