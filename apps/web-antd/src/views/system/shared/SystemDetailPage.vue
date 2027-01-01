<script lang="ts" setup>
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, Spin } from 'ant-design-vue';

defineOptions({ name: 'SystemDetailPage' });

defineProps<{
  backTo: string;
  editPermission?: string;
  editTo: string;
  loadFailed: boolean;
  loading: boolean;
  title: string;
}>();

const router = useRouter();
</script>

<template>
  <Page :title="title">
    <Alert
      v-if="loadFailed"
      show-icon
      type="error"
      :description="$t('page.system.notFound')"
      :message="$t('page.system.loadFailed')"
    />
    <Spin v-else :spinning="loading">
      <slot></slot>
    </Spin>
    <div class="mt-4 flex justify-end gap-3">
      <Button
        v-if="!loadFailed"
        v-access:code="editPermission"
        type="primary"
        @click="router.push(editTo)"
      >
        {{ $t('page.system.edit') }}
      </Button>
      <Button @click="router.push(backTo)">
        {{ $t('page.system.back') }}
      </Button>
    </div>
  </Page>
</template>
