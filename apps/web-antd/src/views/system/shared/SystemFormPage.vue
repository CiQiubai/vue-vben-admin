<script lang="ts" setup>
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Alert, Button, Card, Spin } from 'ant-design-vue';

defineOptions({ name: 'SystemFormPage' });

withDefaults(
  defineProps<{
    backTo: string;
    loadFailed?: boolean;
    loading?: boolean;
    submitting?: boolean;
    title: string;
  }>(),
  {
    loadFailed: false,
    loading: false,
    submitting: false,
  },
);

const emit = defineEmits<{
  save: [];
}>();

const router = useRouter();
</script>

<template>
  <Page :title="title">
    <Card>
      <Alert
        v-if="loadFailed"
        show-icon
        type="error"
        :description="$t('page.system.notFound')"
        :message="$t('page.system.loadFailed')"
      />
      <Spin v-else :spinning="loading">
        <slot></slot>
        <div
          class="col-span-full flex w-full items-center justify-end gap-3 self-center pb-4"
        >
          <Button @click="router.push(backTo)">
            {{ $t('page.system.back') }}
          </Button>
          <Button
            type="primary"
            :disabled="loading"
            :loading="submitting"
            @click="emit('save')"
          >
            {{ $t('page.system.save') }}
          </Button>
        </div>
      </Spin>
      <div v-if="loadFailed" class="mt-2 flex items-center justify-end gap-3">
        <Button @click="router.push(backTo)">
          {{ $t('page.system.back') }}
        </Button>
      </div>
    </Card>
  </Page>
</template>
