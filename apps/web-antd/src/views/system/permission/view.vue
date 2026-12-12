<script lang="ts" setup>
import type { PermissionDetail } from '#/api';

import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, VbenDescriptions, VbenDescriptionsItem } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, Spin } from 'ant-design-vue';

import { getPermissionDetailApi } from '#/api';

import { resolvePermissionText } from './permission-schema';

defineOptions({ name: 'SystemPermissionView' });

const route = useRoute();
const router = useRouter();

const id = route.params.id as string;

const loading = ref(true);
const loadFailed = ref(false);
const detail = ref<null | PermissionDetail>(null);

const localized = computed(() =>
  resolvePermissionText(
    detail.value?.name,
    detail.value?.description,
    detail.value?.multilinguals,
  ),
);

async function loadDetail() {
  loading.value = true;
  loadFailed.value = false;
  try {
    detail.value = await getPermissionDetailApi(id);
  } catch {
    // 详情加载失败（如 id 不存在）时展示兜底提示，避免白屏
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(loadDetail);
</script>

<template>
  <Page :title="$t('page.system.permission.viewTitle')">
    <Alert
      v-if="loadFailed"
      show-icon
      type="error"
      :description="$t('page.system.notFound')"
      :message="$t('page.system.loadFailed')"
    />
    <Spin v-else :spinning="loading">
      <VbenDescriptions bordered :column="2">
        <VbenDescriptionsItem :label="$t('page.system.permission.name')">
          {{ localized.name }}
        </VbenDescriptionsItem>
        <VbenDescriptionsItem :label="$t('page.system.permission.expression')">
          {{ detail?.expression }}
        </VbenDescriptionsItem>
        <VbenDescriptionsItem
          :label="$t('page.system.permission.description')"
          span="filled"
        >
          {{ localized.description }}
        </VbenDescriptionsItem>
      </VbenDescriptions>
    </Spin>
    <div class="mt-4 flex justify-end gap-3">
      <Button
        v-if="!loadFailed"
        type="primary"
        @click="router.push(`/system/permission/edit/${id}`)"
      >
        {{ $t('page.system.edit') }}
      </Button>
      <Button @click="router.push('/system/permission')">
        {{ $t('page.system.back') }}
      </Button>
    </div>
  </Page>
</template>
