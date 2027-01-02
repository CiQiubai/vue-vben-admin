<script lang="ts" setup>
import type { ListConfigFormState } from './query-config-schema';

import type { QueryEntityConfigItem } from '#/api';

import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';
import { $t } from '@vben/locales';

import {
  Alert,
  Button,
  Card,
  Input,
  message,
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
} from './query-config-schema';

defineOptions({ name: 'SystemQueryConfigListConfig' });

const route = useRoute();
const { setTabTitle } = useTabs();
const entityKey = String(route.params.entityKey ?? '');

const entity = ref<QueryEntityConfigItem>();
const initialForm = ref<ListConfigFormState>({ fields: [] });
const form = ref<ListConfigFormState>({ fields: [] });
const loading = ref(true);
const loadFailed = ref(false);
const saving = ref(false);

const pendingPayload = computed(() =>
  toListConfigPayload(form.value, initialForm.value),
);
const hasChanges = computed(() => pendingPayload.value !== null);

const language = computed(() => currentQueryLanguage());

const tabTitle = computed(
  () =>
    `${$t('page.entityQuery.listConfig')} · ${entity.value?.label ?? entityKey}`,
);

const columns = computed(() => [
  {
    key: 'field',
    title: $t('page.entityQuery.field'),
    width: 260,
  },
  {
    key: 'name',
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

onMounted(async () => {
  await load();
  await setTabTitle(tabTitle);
});

async function load() {
  loading.value = true;
  loadFailed.value = false;
  try {
    const loaded = await getQueryConfigEntityApi(entityKey);
    entity.value = loaded;
    initialForm.value = createListConfigFormState(loaded);
    form.value = createListConfigFormState(loaded);
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (!entity.value || !pendingPayload.value) {
    return;
  }

  saving.value = true;
  try {
    await saveQueryConfigEntityApi(
      entity.value.entityKey,
      pendingPayload.value,
    );
    message.success($t('page.entityQuery.listConfigSaved'));
    await load();
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Page :title="tabTitle">
    <Card>
      <Alert
        v-if="loadFailed"
        show-icon
        type="error"
        :description="$t('page.system.notFound')"
        :message="$t('page.system.loadFailed')"
      />
      <Spin v-else :spinning="loading">
        <div class="flex flex-col gap-4">
          <Alert show-icon type="info">
            {{ $t('page.entityQuery.listConfigHint') }}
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
                    <Tag>
                      {{ $t(`page.entityQuery.types.${record.type}`) }}
                    </Tag>
                    <Tag v-if="record.isKey" color="processing">
                      {{ $t('page.system.queryConfig.primaryKey') }}
                    </Tag>
                  </div>
                  <span class="text-muted-foreground text-xs">
                    {{ record.key }}
                  </span>
                </div>
              </template>
              <template v-else-if="column.key === 'name'">
                <Input
                  v-if="record.nameEditable"
                  v-model:value="record.names[language]"
                  :placeholder="record.label"
                  size="small"
                />
                <span v-else class="text-muted-foreground">
                  {{ record.label }}
                </span>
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

          <div class="flex justify-end">
            <Button
              :disabled="loading || !hasChanges"
              :loading="saving"
              type="primary"
              @click="save"
            >
              {{ $t('page.system.save') }}
            </Button>
          </div>
        </div>
      </Spin>
    </Card>
  </Page>
</template>
