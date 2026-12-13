<script lang="ts" setup>
import type { QueryRow } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, message, Modal } from 'ant-design-vue';

import { deletePermissionApi } from '#/api';
import AdvancedQueryGrid from '#/components/advanced-query/AdvancedQueryGrid.vue';

defineOptions({ name: 'SystemPermissionList' });

const router = useRouter();

function viewPermission(row: QueryRow) {
  router.push(`/system/permission/view/${row.id}`);
}

function editPermission(row: QueryRow) {
  router.push(`/system/permission/edit/${row.id}`);
}

function handleDelete(row: QueryRow, refresh: () => Promise<unknown>) {
  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('page.system.permission.deleteConfirm', [row.name]),
    okText: $t('common.confirm'),
    title: $t('common.confirm-title'),
    onOk: async () => {
      await deletePermissionApi(row.id);
      message.success($t('page.system.permission.deleteSuccess'));
      await refresh();
    },
  });
}
</script>

<template>
  <Page auto-content-height>
    <AdvancedQueryGrid
      entity="permission"
      :title="$t('page.system.permission.list')"
    >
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
      <template #action="{ row, refresh }">
        <Button size="small" type="link" @click="viewPermission(row)">
          {{ $t('page.system.view') }}
        </Button>
        <Button
          v-access:code="'sys:permission:edit'"
          size="small"
          type="link"
          @click="editPermission(row)"
        >
          {{ $t('page.system.edit') }}
        </Button>
        <Button
          v-access:code="'sys:permission:delete'"
          danger
          size="small"
          type="link"
          @click="handleDelete(row, refresh)"
        >
          {{ $t('page.system.delete') }}
        </Button>
      </template>
    </AdvancedQueryGrid>
  </Page>
</template>
