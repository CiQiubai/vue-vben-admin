<script lang="ts" setup>
import type { UserDetail } from '#/api';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { VbenDescriptions, VbenDescriptionsItem } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Tag } from 'ant-design-vue';

import { getUserDetailApi } from '#/api';

import SystemDetailPage from '../shared/SystemDetailPage.vue';

defineOptions({ name: 'SystemUserView' });

const route = useRoute();
const id = route.params.id as string;

const loading = ref(true);
const loadFailed = ref(false);
const detail = ref<null | UserDetail>(null);

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    detail.value = await getUserDetailApi(id);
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
    back-to="/system/user"
    edit-permission="entity:user:edit"
    :edit-to="`/system/user/edit/${id}`"
    :load-failed="loadFailed"
    :loading="loading"
    :title="$t('page.system.user.viewTitle')"
  >
    <VbenDescriptions bordered :column="2">
      <VbenDescriptionsItem :label="$t('page.system.user.userName')">
        {{ detail?.userName }}
      </VbenDescriptionsItem>
      <VbenDescriptionsItem :label="$t('page.system.user.nickName')">
        {{ detail?.nickName }}
      </VbenDescriptionsItem>
      <VbenDescriptionsItem :label="$t('page.system.user.email')">
        {{ detail?.email }}
      </VbenDescriptionsItem>
      <VbenDescriptionsItem :label="$t('page.system.user.roles')">
        <Tag v-for="name in detail?.roleNames ?? []" :key="name" color="blue">
          {{ name }}
        </Tag>
      </VbenDescriptionsItem>
    </VbenDescriptions>
  </SystemDetailPage>
</template>
