<script lang="ts" setup>
import type { QueryRow } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button } from 'ant-design-vue';

import AdvancedQueryGrid from '#/components/advanced-query/AdvancedQueryGrid.vue';

defineOptions({ name: 'SystemPermissionList' });

const router = useRouter();

function viewPermission(row: QueryRow) {
  router.push(`/system/permission/view/${row.id}`);
}

function editPermission(row: QueryRow) {
  router.push(`/system/permission/edit/${row.id}`);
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
      <template #action="{ row }">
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
      </template>
    </AdvancedQueryGrid>
  </Page>
</template>
