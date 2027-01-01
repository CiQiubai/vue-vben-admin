<script lang="ts" setup>
import type { PermissionDetail } from '#/api';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { VbenDescriptions, VbenDescriptionsItem } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { getPermissionDetailApi } from '#/api';

import SystemDetailPage from '../shared/SystemDetailPage.vue';

defineOptions({ name: 'SystemPermissionView' });

const route = useRoute();
const id = route.params.id as string;

const loading = ref(true);
const loadFailed = ref(false);
const detail = ref<null | PermissionDetail>(null);

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    detail.value = await getPermissionDetailApi(id);
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(loadDetail);
</script>

<template>
  <SystemDetailPage
    back-to="/system/permission"
    edit-permission="entity:permission:edit"
    :edit-to="`/system/permission/edit/${id}`"
    :load-failed="loadFailed"
    :loading="loading"
    :title="$t('page.system.permission.viewTitle')"
  >
    <VbenDescriptions bordered :column="2">
      <VbenDescriptionsItem :label="$t('page.system.permission.name')">
        {{ detail?.name }}
      </VbenDescriptionsItem>
      <VbenDescriptionsItem :label="$t('page.system.permission.expression')">
        {{ detail?.expression }}
      </VbenDescriptionsItem>
      <VbenDescriptionsItem
        :label="$t('page.system.permission.description')"
        span="filled"
      >
        {{ detail?.description }}
      </VbenDescriptionsItem>
    </VbenDescriptions>
  </SystemDetailPage>
</template>
