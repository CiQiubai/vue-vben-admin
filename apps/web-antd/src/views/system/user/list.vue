<script lang="ts" setup>
import type { QueryRow } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, message, Modal } from 'ant-design-vue';

import { deleteUserApi } from '#/api';
import AdvancedQueryGrid from '#/components/advanced-query/AdvancedQueryGrid.vue';

defineOptions({ name: 'SystemUserList' });

const router = useRouter();

function viewUser(row: QueryRow) {
  router.push(`/system/user/view/${row.id}`);
}

function editUser(row: QueryRow) {
  router.push(`/system/user/edit/${row.id}`);
}

function handleDelete(row: QueryRow, refresh: () => Promise<unknown>) {
  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('page.system.user.deleteConfirm', [row.userName]),
    okText: $t('common.confirm'),
    title: $t('common.confirm-title'),
    onOk: async () => {
      await deleteUserApi(row.id);
      message.success($t('page.system.user.deleteSuccess'));
      await refresh();
    },
  });
}
</script>

<template>
  <Page auto-content-height>
    <AdvancedQueryGrid entity="user" :title="$t('page.system.user.list')">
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
      <template #action="{ row, refresh }">
        <Button size="small" type="link" @click="viewUser(row)">
          {{ $t('page.system.view') }}
        </Button>
        <Button
          v-access:code="'sys:user:edit'"
          size="small"
          type="link"
          @click="editUser(row)"
        >
          {{ $t('page.system.edit') }}
        </Button>
        <Button
          v-access:code="'sys:user:delete'"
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
