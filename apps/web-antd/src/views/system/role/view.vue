<script lang="ts" setup>
import type { RoleDetail } from '#/api';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { VbenDescriptions, VbenDescriptionsItem } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Tag } from 'ant-design-vue';

import { getRoleDetailApi } from '#/api';

import SystemDetailPage from '../shared/SystemDetailPage.vue';

defineOptions({ name: 'SystemRoleView' });

const route = useRoute();
const id = route.params.id as string;

const loading = ref(true);
const loadFailed = ref(false);
const detail = ref<null | RoleDetail>(null);

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    detail.value = await getRoleDetailApi(id);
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
    back-to="/system/role"
    edit-permission="entity:role:edit"
    :edit-to="`/system/role/edit/${id}`"
    :load-failed="loadFailed"
    :loading="loading"
    :title="$t('page.system.role.viewTitle')"
  >
    <VbenDescriptions bordered :column="2">
      <VbenDescriptionsItem :label="$t('page.system.role.name')">
        {{ detail?.name }}
      </VbenDescriptionsItem>
      <VbenDescriptionsItem :label="$t('page.system.role.permissions')">
        <Tag
          v-for="name in detail?.permissionNames ?? []"
          :key="name"
          color="blue"
        >
          {{ name }}
        </Tag>
      </VbenDescriptionsItem>
    </VbenDescriptions>
  </SystemDetailPage>
</template>
