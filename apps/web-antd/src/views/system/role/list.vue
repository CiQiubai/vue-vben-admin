<script lang="ts" setup>
import type { QueryRow } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, message, Modal } from 'ant-design-vue';

import { deleteRoleApi } from '#/api';
import AdvancedQueryGrid from '#/components/advanced-query/AdvancedQueryGrid.vue';

defineOptions({ name: 'SystemRoleList' });

const router = useRouter();

function viewRole(row: QueryRow) {
  router.push(`/system/role/view/${row.id}`);
}

function editRole(row: QueryRow) {
  router.push(`/system/role/edit/${row.id}`);
}

function handleDelete(row: QueryRow, refresh: () => Promise<unknown>) {
  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('page.system.role.deleteConfirm', [row.name]),
    okText: $t('common.confirm'),
    title: $t('common.confirm-title'),
    onOk: async () => {
      await deleteRoleApi(row.id);
      message.success($t('page.system.role.deleteSuccess'));
      await refresh();
    },
  });
}
</script>

<template>
  <Page auto-content-height>
    <AdvancedQueryGrid entity="role" :title="$t('page.system.role.list')">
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
      <template #action="{ row, refresh }">
        <Button size="small" type="link" @click="viewRole(row)">
          {{ $t('page.system.view') }}
        </Button>
        <Button
          v-access:code="'sys:role:edit'"
          size="small"
          type="link"
          @click="editRole(row)"
        >
          {{ $t('page.system.edit') }}
        </Button>
        <Button
          v-access:code="'sys:role:delete'"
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
