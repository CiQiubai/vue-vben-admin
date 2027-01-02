<script lang="ts" setup>
import type { QueryRow } from '#/api';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, message, Modal } from 'ant-design-vue';

import EntityQueryGrid from '#/components/entity-query/EntityQueryGrid.vue';

defineOptions({ name: 'SystemEntityList' });

const props = defineProps<{
  createTitle: string;
  deleteApi: (id: number | string) => Promise<unknown>;
  deleteConfirmKey: string;
  deleteSuccessKey: string;
  entity: string;
  labelField: string;
  routePrefix: string;
  title: string;
}>();

const router = useRouter();

function handleDelete(row: QueryRow, refresh: () => Promise<unknown>) {
  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t(props.deleteConfirmKey, [row[props.labelField] ?? row.id]),
    okText: $t('common.confirm'),
    title: $t('common.confirm-title'),
    onOk: async () => {
      await props.deleteApi(row.id);
      message.success($t(props.deleteSuccessKey));
      await refresh();
    },
  });
}
</script>

<template>
  <Page auto-content-height>
    <EntityQueryGrid
      :entity="entity"
      :required-columns="[labelField]"
      :title="title"
    >
      <template #toolbar-tools>
        <Button
          v-access:code="`entity:${entity}:add`"
          type="primary"
          @click="router.push(`${routePrefix}/create`)"
        >
          <IconifyIcon icon="lucide:plus" class="mr-1 size-4" />
          {{ createTitle }}
        </Button>
      </template>
      <template #action="{ row, refresh }">
        <Button
          size="small"
          type="link"
          @click="router.push(`${routePrefix}/view/${row.id}`)"
        >
          {{ $t('page.system.view') }}
        </Button>
        <Button
          v-access:code="`entity:${entity}:edit`"
          size="small"
          type="link"
          @click="router.push(`${routePrefix}/edit/${row.id}`)"
        >
          {{ $t('page.system.edit') }}
        </Button>
        <Button
          v-access:code="`entity:${entity}:delete`"
          danger
          size="small"
          type="link"
          @click="handleDelete(row, refresh)"
        >
          {{ $t('page.system.delete') }}
        </Button>
      </template>
    </EntityQueryGrid>
  </Page>
</template>
