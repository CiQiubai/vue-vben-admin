<script lang="ts" setup>
import type { UserDetail } from '#/api';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, VbenDescriptions, VbenDescriptionsItem } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, Spin, Tag } from 'ant-design-vue';

import { getUserDetailApi } from '#/api';

defineOptions({ name: 'SystemUserView' });

const route = useRoute();
const router = useRouter();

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
    // 详情加载失败（如 id 不存在）时展示兜底提示，避免白屏
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(loadDetail);
</script>

<template>
  <Page :title="$t('page.system.user.viewTitle')">
    <Alert
      v-if="loadFailed"
      show-icon
      type="error"
      :description="$t('page.system.notFound')"
      :message="$t('page.system.loadFailed')"
    />
    <Spin v-else :spinning="loading">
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
    </Spin>
    <div class="mt-4 flex justify-end gap-3">
      <Button
        v-if="!loadFailed"
        type="primary"
        @click="router.push(`/system/user/edit/${id}`)"
      >
        {{ $t('page.system.edit') }}
      </Button>
      <Button @click="router.push('/system/user')">
        {{ $t('page.system.back') }}
      </Button>
    </div>
  </Page>
</template>
