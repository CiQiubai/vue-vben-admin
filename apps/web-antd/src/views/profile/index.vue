<script lang="ts" setup>
import { computed, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';
import { preferences } from '@vben/preferences';
import { useUserStore } from '@vben/stores';

import {
  Card,
  Separator,
  Tabs,
  TabsList,
  TabsTrigger,
  VbenAvatar,
} from '@vben-core/shadcn-ui';

import ProfileBaseSetting from './base-setting.vue';
import ProfileNotificationSetting from './notification-setting.vue';
import ProfilePasswordSetting from './password-setting.vue';
import ProfileSecuritySetting from './security-setting.vue';

defineOptions({ name: 'Profile' });

const userStore = useUserStore();
const activeTab = ref('basic');

const tabs = computed(() => [
  { label: $t('page.profile.tabBasic'), value: 'basic' },
  { label: $t('page.profile.tabSecurity'), value: 'security' },
  { label: $t('page.profile.tabPassword'), value: 'password' },
  { label: $t('page.profile.tabNotice'), value: 'notice' },
]);
</script>

<template>
  <Page auto-content-height>
    <div class="flex size-full">
      <Card class="w-1/6 flex-none">
        <div class="mt-4 flex-col-center h-40 gap-4">
          <VbenAvatar
            :src="userStore.userInfo?.avatar || preferences.app.defaultAvatar"
            class="size-20"
          />
          <span class="text-lg font-semibold">
            {{ userStore.userInfo?.realName ?? '' }}
          </span>
          <span class="text-foreground/80 text-sm">
            {{ userStore.userInfo?.username ?? '' }}
          </span>
        </div>
        <Separator class="my-4" />
        <Tabs v-model="activeTab" class="m-4" orientation="vertical">
          <TabsList class="grid h-auto w-full grid-cols-1 bg-card">
            <TabsTrigger
              v-for="tab in tabs"
              :key="tab.value"
              :value="tab.value"
              class="h-12 justify-start data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {{ tab.label }}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </Card>
      <Card class="ml-4 w-5/6 flex-auto p-8">
        <ProfileBaseSetting v-if="activeTab === 'basic'" />
        <ProfileSecuritySetting v-else-if="activeTab === 'security'" />
        <ProfilePasswordSetting v-else-if="activeTab === 'password'" />
        <ProfileNotificationSetting v-else-if="activeTab === 'notice'" />
      </Card>
    </div>
  </Page>
</template>
