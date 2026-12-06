<script lang="ts" setup>
import { ref } from 'vue';

import { $t } from '@vben/locales';

import { Switch } from '@vben-core/shadcn-ui';

const items = ref([
  { fieldName: 'accountPassword', value: true },
  { fieldName: 'systemMessage', value: true },
  { fieldName: 'todoTask', value: true },
]);
</script>

<template>
  <div class="space-y-4">
    <div
      v-for="item in items"
      :key="item.fieldName"
      class="flex flex-row items-center justify-between rounded-lg border p-4"
    >
      <div class="space-y-0.5">
        <div class="text-base font-medium">
          {{ $t(`page.profile.notice.${item.fieldName}.label`) }}
        </div>
        <p class="text-muted-foreground text-sm">
          {{ $t(`page.profile.notice.${item.fieldName}.description`) }}
        </p>
      </div>
      <Switch v-model="item.value" />
    </div>
  </div>
</template>
