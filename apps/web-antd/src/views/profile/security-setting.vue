<script lang="ts" setup>
import { ref } from 'vue';

import { $t } from '@vben/locales';

import { Switch } from '@vben-core/shadcn-ui';

const items = ref([
  { fieldName: 'accountPassword', value: true },
  { fieldName: 'phone', value: false },
  { fieldName: 'question', value: false },
  { fieldName: 'mfa', value: false },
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
          {{ $t(`page.profile.security.${item.fieldName}.label`) }}
        </div>
        <p class="text-muted-foreground text-sm">
          {{ $t(`page.profile.security.${item.fieldName}.description`) }}
        </p>
      </div>
      <Switch v-model="item.value" />
    </div>
  </div>
</template>
