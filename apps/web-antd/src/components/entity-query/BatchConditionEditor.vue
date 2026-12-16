<script lang="ts" setup>
import type { BatchDraft } from './filter-expression';

import type { QueryField, QueryFieldOption } from '#/api';

import { computed, reactive, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Checkbox, Select } from 'ant-design-vue';

import { getQueryFieldOptionsApi } from '#/api';

import ConditionValueInput from './ConditionValueInput.vue';
import { MAX_BATCH_FIELDS } from './filter-expression';

defineOptions({ name: 'EntityQueryBatchCondition' });

const props = defineProps<{
  entity: string;
  fields: QueryField[];
}>();

const batch = defineModel<BatchDraft>('batch', { required: true });

const selectedRows = ref<number[]>([]);
const referenceOptions = reactive<Record<string, QueryFieldOption[]>>({});

const filterableFields = computed(() =>
  props.fields.filter((field) => field.filterable),
);

const visibleFields = computed(() =>
  batch.value.fields
    .map((key) => props.fields.find((field) => field.key === key))
    .filter((field): field is QueryField => field !== undefined),
);

function fieldOptions(index: number) {
  const current = batch.value.fields[index];
  return filterableFields.value.map((field) => ({
    disabled: field.key !== current && batch.value.fields.includes(field.key),
    label: field.label,
    value: field.key,
  }));
}

function optionsOf(field?: QueryField) {
  if (!field) {
    return [];
  }

  return referenceOptions[field.key] ?? field.options ?? [];
}

async function loadReferenceOptions(key: string) {
  const field = props.fields.find((item) => item.key === key);
  if (!field || field.type !== 'reference' || !field.reference) {
    return;
  }

  if (referenceOptions[key]) {
    return;
  }

  referenceOptions[key] = await getQueryFieldOptionsApi(
    props.entity,
    key,
    undefined,
    50,
  );
}

watch(
  () => batch.value.rows.length,
  (length) => {
    selectedRows.value = selectedRows.value.filter((index) => index < length);
  },
);

watch(
  () => [...batch.value.fields],
  (keys) => {
    for (const key of keys) {
      void loadReferenceOptions(key);
    }
  },
  { immediate: true },
);

function setFieldAt(index: number, key: string) {
  const previous = batch.value.fields[index];
  if (previous === key) {
    return;
  }

  batch.value.fields[index] = key;
  for (const row of batch.value.rows) {
    row[index] = undefined;
  }
  void loadReferenceOptions(key);
}

function addField() {
  if (batch.value.fields.length >= MAX_BATCH_FIELDS) {
    return;
  }

  const unused = filterableFields.value.find(
    (field) => !batch.value.fields.includes(field.key),
  );
  if (!unused) {
    return;
  }

  batch.value.fields.push(unused.key);
  for (const row of batch.value.rows) {
    row.push(undefined);
  }
  void loadReferenceOptions(unused.key);
}

function removeField(index: number) {
  if (batch.value.fields.length <= 2) {
    return;
  }

  batch.value.fields.splice(index, 1);
  for (const row of batch.value.rows) {
    row.splice(index, 1);
  }
}

function addRow() {
  batch.value.rows.push(
    Array.from({ length: batch.value.fields.length }, () => undefined),
  );
}

function toggleRow(index: number, checked: boolean) {
  selectedRows.value = checked
    ? [...selectedRows.value, index]
    : selectedRows.value.filter((item) => item !== index);
}

function onRowCheckChange(index: number, event: unknown) {
  toggleRow(
    index,
    Boolean((event as { target?: { checked?: boolean } })?.target?.checked),
  );
}

function removeSelectedRows() {
  const selected = new Set(selectedRows.value);
  batch.value.rows = batch.value.rows.filter(
    (_, index) => !selected.has(index),
  );
  selectedRows.value = [];
}

function clearRows() {
  batch.value.rows = [];
  selectedRows.value = [];
}
</script>

<template>
  <div class="flex h-full flex-col gap-2">
    <div class="flex flex-wrap items-center gap-1">
      <template v-for="(key, index) in batch.fields" :key="`${key}-${index}`">
        <div class="flex items-center">
          <Select
            :options="fieldOptions(index)"
            :value="key"
            class="w-40"
            option-filter-prop="label"
            show-search
            size="small"
            @change="(value) => setFieldAt(index, value as string)"
          />
          <Button
            v-if="batch.fields.length > 2"
            size="small"
            type="text"
            @click="removeField(index)"
          >
            <IconifyIcon icon="lucide:x" class="size-3" />
          </Button>
        </div>
      </template>

      <Button
        :disabled="batch.fields.length >= MAX_BATCH_FIELDS"
        size="small"
        type="dashed"
        @click="addField"
      >
        <IconifyIcon icon="lucide:plus" class="mr-1 size-3" />
        {{ $t('page.entityQuery.addField') }}
      </Button>
    </div>

    <div class="flex items-center gap-1">
      <Button size="small" type="link" @click="addRow">
        {{ $t('page.entityQuery.addRow') }}
      </Button>
      <Button
        :disabled="selectedRows.length === 0"
        size="small"
        type="link"
        @click="removeSelectedRows"
      >
        {{ $t('page.entityQuery.removeRow') }}
      </Button>
      <Button
        :disabled="batch.rows.length === 0"
        size="small"
        type="link"
        @click="clearRows"
      >
        {{ $t('page.entityQuery.reset') }}
      </Button>
    </div>

    <div class="min-h-0 flex-1 overflow-auto">
      <div
        class="bg-muted/60 flex items-center gap-2 rounded-sm px-2 py-1 text-xs font-medium"
      >
        <span class="w-5"></span>
        <span
          v-for="field in visibleFields"
          :key="field.key"
          class="min-w-0 flex-1"
        >
          {{ field.label }}
        </span>
      </div>

      <div
        v-for="(row, index) in batch.rows"
        :key="index"
        class="flex items-center gap-2 border-b px-2 py-1.5"
      >
        <Checkbox
          :checked="selectedRows.includes(index)"
          @change="(event) => onRowCheckChange(index, event)"
        />
        <div
          v-for="(field, column) in visibleFields"
          :key="field.key"
          class="min-w-0 flex-1"
        >
          <ConditionValueInput
            :field="field"
            :model-value="row[column]"
            operator="equals"
            :options="optionsOf(field)"
            @update:model-value="(value) => (row[column] = value)"
          />
        </div>
      </div>

      <div
        v-if="batch.rows.length === 0"
        class="text-muted-foreground py-6 text-center text-xs"
      >
        {{ $t('page.entityQuery.batchEmpty') }}
      </div>
    </div>
  </div>
</template>
