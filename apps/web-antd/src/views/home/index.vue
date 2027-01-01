<script setup lang="ts">
import { computed } from 'vue';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';
import { useUserStore } from '@vben/stores';

import { Card, Tag, Typography } from 'ant-design-vue';

defineOptions({ name: 'Home' });

const userStore = useUserStore();
const displayName = computed(
  () => userStore.userInfo?.realName || userStore.userInfo?.username || '',
);
const roles = computed(() => userStore.userInfo?.roles ?? []);
</script>

<template>
  <Page>
    <Card>
      <Typography.Title :level="4" class="!mb-2">
        {{ $t('page.home.title') }}
      </Typography.Title>
      <Typography.Paragraph class="text-muted-foreground !mb-3">
        {{ displayName }}
      </Typography.Paragraph>
      <div v-if="roles.length > 0" class="flex flex-wrap gap-1.5">
        <Tag v-for="role in roles" :key="role" color="blue">
          {{ role }}
        </Tag>
      </div>
    </Card>
  </Page>
</template>
