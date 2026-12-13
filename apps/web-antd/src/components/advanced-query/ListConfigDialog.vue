<script lang="ts" setup>
import type { QueryEntityConfigItem } from '#/api';
import type { ListConfigFormState } from '#/views/system/query-config/query-config-schema';

import { computed, ref, watch } from 'vue';

import { $t } from '@vben/locales';

import {
  Alert,
  Input,
  message,
  Modal,
  Spin,
  Switch,
  Table,
  Tag,
} from 'ant-design-vue';

import { getQueryConfigEntityApi, saveQueryConfigEntityApi } from '#/api';
import {
  createListConfigFormState,
  currentQueryLanguage,
  toListConfigPayload,
} from '#/views/system/query-config/query-config-schema';

defineOptions({ name: 'AdvancedQueryListConfig' });

const props = defineProps<{
  entityKey: string;
  open: boolean;
}>();

const emit = defineEmits<{
  (event: 'saved'): void;
  (event: 'update:open', value: boolean): void;
}>();

const entity = ref<QueryEntityConfigItem>();
const form = ref<ListConfigFormState>({ fields: [] });
const loading = ref(false);
const saving = ref(false);

const language = computed(() => currentQueryLanguage());

const title = computed(
  () =>
    `${$t('page.advancedQuery.listConfig')} · ${entity.value?.label ?? props.entityKey}`,
);

const columns = computed(() => [
  {
    key: 'field',
    title: $t('page.advancedQuery.field'),
    width: 260,
  },
  {
    key: `name:${language.value}`,
    minWidth: 200,
    title: $t('page.system.queryConfig.fieldName'),
  },
  {
    key: 'showInQuery',
    title: $t('page.system.queryConfig.showInQuery'),
    width: 130,
  },
  {
    key: 'defaultColumn',
    title: $t('page.system.queryConfig.defaultColumn'),
    width: 140,
  },
]);

watch(
  () => props.open,
  async (open) => {
    if (open) {
      await load();
    }
  },
);

async function load() {
  loading.value = true;
  try {
    const loaded = await getQueryConfigEntityApi(props.entityKey);
    entity.value = loaded;
    form.value = createListConfigFormState(loaded);
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  try {
    await saveQueryConfigEntityApi(
      props.entityKey,
      toListConfigPayload(form.value),
    );
    message.success($t('page.advancedQuery.listConfigSaved'));
    emit('saved');
    close();
  } finally {
    saving.value = false;
  }
}

function close() {
  emit('update:open', false);
}

function fieldLanguage(columnKey: unknown) {
  return typeof columnKey === 'string' && columnKey.startsWith('name:')
    ? columnKey.slice(5)
    : '';
}
</script>

<template>
  <Modal
    :cancel-text="$t('common.cancel')"
    :confirm-loading="saving"
    :ok-text="$t('page.system.save')"
    :open="open"
    :title="title"
    :width="900"
    @cancel="close"
    @ok="save"
  >
    <Spin :spinning="loading">
      <div class="flex flex-col gap-4">
        <Alert show-icon type="info">
          {{ $t('page.advancedQuery.listConfigHint') }}
        </Alert>

        <Table
          :columns="columns"
          :data-source="form.fields"
          :pagination="false"
          row-key="key"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'field'">
              <div
                class="flex flex-col"
                :class="record.parentKey ? 'border-l pl-6' : ''"
              >
                <div class="flex items-center gap-2">
                  <span class="font-medium">{{ record.label }}</span>
                  <Tag>{{ $t(`page.advancedQuery.types.${record.type}`) }}</Tag>
                  <Tag v-if="record.isKey" color="processing">
                    {{ $t('page.system.queryConfig.primaryKey') }}
                  </Tag>
                </div>
                <span class="text-muted-foreground text-xs">
                  {{ record.key }}
                </span>
              </div>
            </template>
            <template v-else-if="fieldLanguage(column.key)">
              <Input
                v-model:value="record.names[language]"
                :placeholder="record.label"
                size="small"
              />
            </template>
            <template v-else-if="column.key === 'showInQuery'">
              <Switch v-model:checked="record.showInQuery" size="small" />
            </template>
            <template v-else-if="column.key === 'defaultColumn'">
              <Switch
                v-model:checked="record.defaultColumn"
                :disabled="!record.showInQuery"
                size="small"
              />
            </template>
          </template>
        </Table>
      </div>
    </Spin>
  </Modal>
</template>
