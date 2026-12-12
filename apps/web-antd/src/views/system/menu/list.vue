<script lang="ts" setup>
import type { MenuListItem, MenuType } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, message, Modal, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteMenuApi, getMenuListApi } from '#/api';

import { resolveMenuTitle } from './menu-schema';

defineOptions({ name: 'SystemMenuList' });

const router = useRouter();

const menuTypeMeta: Record<MenuType, { color: string; label: string }> = {
  catalog: { color: 'processing', label: $t('page.system.menu.typeCatalog') },
  embedded: { color: 'success', label: $t('page.system.menu.typeEmbedded') },
  link: { color: 'warning', label: $t('page.system.menu.typeLink') },
  menu: { color: 'default', label: $t('page.system.menu.typeMenu') },
};

const [Grid, gridApi] = useVbenVxeGrid<MenuListItem>({
  gridOptions: {
    columns: [
      {
        field: 'title',
        fixed: 'left',
        minWidth: 250,
        slots: { default: 'title' },
        title: $t('page.system.menu.menuTitle'),
        treeNode: true,
      },
      {
        align: 'center',
        field: 'type',
        slots: { default: 'type' },
        title: $t('page.system.menu.type'),
        width: 100,
      },
      {
        align: 'left',
        field: 'roles',
        slots: { default: 'roles' },
        title: $t('page.system.menu.roles'),
        width: 160,
      },
      {
        align: 'left',
        field: 'permissions',
        slots: { default: 'permissions' },
        title: $t('page.system.menu.permissions'),
        width: 240,
      },
      {
        align: 'left',
        field: 'path',
        title: $t('page.system.menu.routePath'),
        width: 200,
      },
      {
        align: 'left',
        field: 'component',
        title: $t('page.system.menu.component'),
        width: 390,
      },
      {
        align: 'center',
        field: 'status',
        slots: { default: 'status' },
        title: $t('page.system.menu.status'),
        width: 100,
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
        query: async () => await getMenuListApi(),
      },
    },
    rowConfig: { keyField: 'id' },
    toolbarConfig: {
      custom: true,
      export: false,
      refresh: true,
      zoom: true,
    },
    treeConfig: { childrenField: 'children', rowField: 'id', transform: false },
  },
});

function handleDelete(row: MenuListItem) {
  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('page.system.menu.deleteConfirm', [
      resolveMenuTitle(row.title, row.multilinguals),
    ]),
    okText: $t('common.confirm'),
    onOk: async () => {
      await deleteMenuApi(row.id);
      message.success($t('page.system.menu.deleteSuccess'));
      await gridApi.query();
    },
    title: $t('common.confirm-title'),
  });
}
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="$t('page.system.menu.list')">
      <template #toolbar-tools>
        <Button
          v-access:code="'sys:menu:add'"
          type="primary"
          @click="router.push('/system/menu/create')"
        >
          <IconifyIcon icon="lucide:plus" class="mr-1 size-4" />
          {{ $t('page.system.menu.addMenu') }}
        </Button>
      </template>
      <template #title="{ row }">
        <div class="flex w-full items-center gap-1">
          <div class="size-5 shrink-0">
            <IconifyIcon v-if="row.icon" :icon="row.icon" class="size-full" />
          </div>
          <span class="flex-auto">{{
            resolveMenuTitle(row.title, row.multilinguals)
          }}</span>
        </div>
      </template>
      <template #type="{ row }">
        <Tag :color="menuTypeMeta[row.type]?.color">
          {{ menuTypeMeta[row.type]?.label }}
        </Tag>
      </template>
      <template #roles="{ row }">
        <Tag v-for="role in row.roles" :key="role.id" color="blue">
          {{ role.name }}
        </Tag>
      </template>
      <template #permissions="{ row }">
        <Tag v-for="permission in row.permissions" :key="permission.id">
          {{ permission.expression || permission.name }}
        </Tag>
      </template>
      <template #status="{ row }">
        <Tag :color="row.status ? 'success' : 'error'">
          {{ row.status ? $t('common.enabled') : $t('common.disabled') }}
        </Tag>
      </template>
      <template #action="{ row }">
        <div class="flex justify-end">
          <Button
            v-access:code="'sys:menu:add'"
            size="small"
            type="link"
            @click="router.push(`/system/menu/create?parentId=${row.id}`)"
          >
            {{ $t('page.system.menu.addChild') }}
          </Button>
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
        </div>
      </template>
    </Grid>
  </Page>
</template>
