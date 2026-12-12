<script lang="ts" setup>
import type { EntityFormState } from './query-config-schema';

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

import { getQueryConfigEntitiesApi, saveQueryConfigEntityApi } from '#/api';

import {
  createEntityFormState,
  currentQueryLanguage,
  toEntityPayload,
} from './query-config-schema';

defineOptions({ name: 'SystemQueryConfigEntity' });

const route = useRoute();
const { setTabTitle } = useTabs();

const entityKey = String(route.params.entityKey ?? '');
const entity = ref<QueryEntityConfigItem>();
const form = ref<EntityFormState>({ fields: [], names: {}, showInQuery: true });
const loading = ref(true);
const loadFailed = ref(false);
const saving = ref(false);

const tabTitle = computed(
  () =>
    `${$t('page.system.queryConfig.entityConfigTitle')} - ${entity.value?.label ?? entityKey}`,
);

// 名称只编辑当前界面语言，切换界面语言保存其他语言。
const language = computed(() => currentQueryLanguage());

const columns = computed(() => [
  { key: 'field', title: $t('page.system.queryConfig.field'), width: 190 },
  { key: 'type', title: $t('page.system.queryConfig.fieldType'), width: 100 },
  { key: 'isKey', title: '', width: 90 },
  {
    key: `name:${language.value}`,
    minWidth: 200,
    title: $t('page.system.queryConfig.fieldName'),
  },
  {
    key: 'showInQuery',
    title: $t('page.system.queryConfig.showInQuery'),
    width: 120,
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
    const items = await getQueryConfigEntitiesApi();
    const found = items.find((item) => item.entityKey === entityKey);
    if (!found) {
      loadFailed.value = true;
      return;
    }

    entity.value = found;
    form.value = createEntityFormState(found);
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (!entity.value) {
    return;
  }

  saving.value = true;
  try {
    await saveQueryConfigEntityApi(
      entity.value.entityKey,
      toEntityPayload(form.value),
    );
    message.success($t('page.system.queryConfig.saveSuccess'));
    await load();
  } finally {
    saving.value = false;
  }
}

function fieldLanguage(columnKey: unknown) {
  return typeof columnKey === 'string' && columnKey.startsWith('name:')
    ? columnKey.slice(5)
    : '';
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
        <div class="flex flex-col gap-6">
          <div class="flex items-center gap-3">
            <span class="text-muted-foreground w-24 text-sm">
              {{ $t('page.system.queryConfig.showInQuery') }}
            </span>
            <Switch v-model:checked="form.showInQuery" />
          </div>

          <div class="flex flex-col gap-2">
            <span class="font-medium">
              {{ $t('page.system.queryConfig.entityName') }}
            </span>
            <Input
              v-model:value="form.names[language]"
              :placeholder="entity?.label"
            />
          </div>

          <div class="flex flex-col gap-2">
            <span class="font-medium">
              {{ $t('page.system.queryConfig.fields') }}
            </span>
            <Table
              :columns="columns"
              :data-source="form.fields"
              :pagination="false"
              row-key="key"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'field'">
                  <div class="flex flex-col">
                    <span class="font-medium">{{ record.key }}</span>
                    <span class="text-muted-foreground text-xs">
                      {{ record.label }}
                    </span>
                  </div>
                </template>
                <template v-else-if="column.key === 'type'">
                  <Tag>{{ $t(`page.advancedQuery.types.${record.type}`) }}</Tag>
                </template>
                <template v-else-if="column.key === 'isKey'">
                  <Tag v-if="record.isKey" color="processing">
                    {{ $t('page.system.queryConfig.primaryKey') }}
                  </Tag>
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
              </template>
            </Table>
          </div>

          <div class="flex justify-end">
            <Button
              :disabled="loading"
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
