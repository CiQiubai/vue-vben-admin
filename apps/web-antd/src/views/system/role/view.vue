<script lang="ts" setup>
import type { RoleDetail } from '#/api';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, VbenDescriptions, VbenDescriptionsItem } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, Spin, Tag } from 'ant-design-vue';

import { getRoleDetailApi } from '#/api';

defineOptions({ name: 'SystemRoleView' });

const route = useRoute();
const router = useRouter();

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
    // 详情加载失败（如 id 不存在）时展示兜底提示，避免白屏
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(loadDetail);
</script>

<template>
  <Page :title="$t('page.system.role.viewTitle')">
    <Alert
      v-if="loadFailed"
      show-icon
      type="error"
      :description="$t('page.system.notFound')"
      :message="$t('page.system.loadFailed')"
    />
    <Spin v-else :spinning="loading">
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
    </Spin>
    <div class="mt-4 flex justify-end gap-3">
      <Button
        v-if="!loadFailed"
        type="primary"
        @click="router.push(`/system/role/edit/${id}`)"
      >
        {{ $t('page.system.edit') }}
      </Button>
      <Button @click="router.push('/system/role')">
        {{ $t('page.system.back') }}
      </Button>
    </div>
  </Page>
</template>
