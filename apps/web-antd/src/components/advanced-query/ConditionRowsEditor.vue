<script lang="ts" setup>
import type { ConditionRow } from './filter-expression';

import type { QueryField, QueryOperatorName } from '#/api';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Select } from 'ant-design-vue';

import { getQueryFieldOptionsApi } from '#/api';

import ConditionValueInput from './ConditionValueInput.vue';
import { createConditionRow } from './filter-expression';

defineOptions({ name: 'AdvancedQueryConditionRows' });

const props = defineProps<{
  entity: string;
  fields: QueryField[];
}>();

const rows = defineModel<ConditionRow[]>('rows', { required: true });

const activeId = ref<string>();

const hasActiveRow = computed(() =>
  rows.value.some((row) => row.id === activeId.value),
);

const fieldOptions = computed(() =>
  props.fields
    .filter((field) => field.filterable)
    .map((field) => ({ label: field.label, value: field.key })),
);

const logicOptions = computed(() => [
  { label: $t('page.advancedQuery.and'), value: 'and' },
  { label: $t('page.advancedQuery.or'), value: 'or' },
]);

const PAREN_DEPTHS = [0, 1, 2, 3];

const leftParenOptions = PAREN_DEPTHS.map((depth) => ({
  label: depth === 0 ? '—' : '('.repeat(depth),
  value: depth,
}));

const rightParenOptions = PAREN_DEPTHS.map((depth) => ({
  label: depth === 0 ? '—' : ')'.repeat(depth),
  value: depth,
}));

function parenCount(value: unknown) {
  return Math.min(Math.max(Number(value) || 0, 0), 3);
}

function fieldOf(row: ConditionRow) {
  return props.fields.find((field) => field.key === row.field);
}

function operatorOptions(row: ConditionRow) {
  return (fieldOf(row)?.operators ?? []).map((operator) => ({
    label: $t(`page.advancedQuery.operator.${operator}`),
    value: operator,
  }));
}

function activeIndex() {
  return rows.value.findIndex((row) => row.id === activeId.value);
}

function addRow() {
  rows.value.push(createConditionRow());
}

function insertRow() {
  const index = activeIndex();
  const row = createConditionRow();
  if (index < 0) {
    rows.value.push(row);
    return;
  }

  rows.value.splice(index, 0, row);
  activeId.value = row.id;
}

function copyRow() {
  const index = activeIndex();
  const source = rows.value[index];
  if (!source) {
    return;
  }

  const copy = createConditionRow({
    ...source,
    options: source.options ? [...source.options] : undefined,
    value: Array.isArray(source.value) ? [...source.value] : source.value,
  });
  rows.value.splice(index + 1, 0, copy);
  activeId.value = copy.id;
}

function clearAll() {
  rows.value.splice(0);
  activeId.value = undefined;
}

function removeRow(row: ConditionRow) {
  const index = rows.value.indexOf(row);
  if (index !== -1) {
    rows.value.splice(index, 1);
  }
}

async function onFieldChange(row: ConditionRow, fieldKey: string) {
  row.field = fieldKey;
  row.value = undefined;

  const field = fieldOf(row);
  row.operator = field?.operators?.[0];

  if (!field) {
    row.options = [];
    return;
  }

  if (field.type === 'reference' && field.reference) {
    row.options = await getQueryFieldOptionsApi(
      props.entity,
      field.key,
      undefined,
      50,
    );
    return;
  }

  row.options = field.options ?? [];
}

function onOperatorChange(row: ConditionRow, operator?: QueryOperatorName) {
  row.operator = operator;

  if (operator === 'between' || operator === 'notBetween') {
    row.value = [undefined, undefined];
  } else if (operator === 'in' || operator === 'notIn') {
    row.value = [];
  } else {
    row.value = undefined;
  }
}
</script>

<template>
  <div class="flex h-full flex-col">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
      <span class="text-sm font-medium">
        {{ $t('page.advancedQuery.conditionSetting') }}
      </span>
      <div class="flex items-center gap-1">
        <Button size="small" type="link" @click="clearAll">
          {{ $t('page.advancedQuery.deleteAll') }}
        </Button>
        <Button size="small" type="link" @click="addRow">
          {{ $t('page.advancedQuery.addRow') }}
        </Button>
        <Button
          :disabled="!hasActiveRow"
          size="small"
          type="link"
          @click="insertRow"
        >
          {{ $t('page.advancedQuery.insertRow') }}
        </Button>
        <Button
          :disabled="!hasActiveRow"
          size="small"
          type="link"
          @click="copyRow"
        >
          {{ $t('page.advancedQuery.copyRow') }}
        </Button>
      </div>
    </div>

    <div class="text-muted-foreground min-h-0 flex-1 overflow-auto text-xs">
      <div
        class="bg-muted/60 grid items-center gap-2 rounded-sm px-2 py-1 font-medium"
        style="
          grid-template-columns:
            64px 180px 128px minmax(160px, 1fr)
            64px 88px 32px;
        "
      >
        <span>{{ $t('page.advancedQuery.leftParen') }}</span>
        <span>{{ $t('page.advancedQuery.field') }}</span>
        <span>{{ $t('page.advancedQuery.operatorLabel') }}</span>
        <span>{{ $t('page.advancedQuery.value') }}</span>
        <span>{{ $t('page.advancedQuery.rightParen') }}</span>
        <span>{{ $t('page.advancedQuery.logic') }}</span>
        <span></span>
      </div>

      <div
        v-for="row in rows"
        :key="row.id"
        class="grid cursor-pointer items-center gap-2 border-b px-2 py-1.5 text-sm"
        :class="row.id === activeId ? 'bg-primary/5' : ''"
        style="
          grid-template-columns:
            64px 180px 128px minmax(160px, 1fr)
            64px 88px 32px;
        "
        @click="activeId = row.id"
      >
        <Select
          :options="leftParenOptions"
          :value="row.leftParen"
          size="small"
          @change="(value) => (row.leftParen = parenCount(value))"
        />

        <Select
          :options="fieldOptions"
          :placeholder="$t('page.advancedQuery.field')"
          :value="row.field"
          option-filter-prop="label"
          show-search
          size="small"
          @change="(value) => onFieldChange(row, value as string)"
        />

        <Select
          :options="operatorOptions(row)"
          :placeholder="$t('page.advancedQuery.operatorLabel')"
          :value="row.operator"
          size="small"
          @change="(value) => onOperatorChange(row, value as QueryOperatorName)"
        />

        <ConditionValueInput
          :field="fieldOf(row)"
          :model-value="row.value"
          :operator="row.operator"
          :options="row.options"
          @update:model-value="(value) => (row.value = value)"
        />

        <Select
          :options="rightParenOptions"
          :value="row.rightParen"
          size="small"
          @change="(value) => (row.rightParen = parenCount(value))"
        />

        <Select
          :options="logicOptions"
          :value="row.logic"
          size="small"
          @change="(value) => (row.logic = value as 'and' | 'or')"
        />

        <Button danger size="small" type="text" @click.stop="removeRow(row)">
          <IconifyIcon icon="lucide:trash-2" class="size-4" />
        </Button>
      </div>

      <Button
        block
        class="text-muted-foreground mt-2 border-dashed"
        type="dashed"
        @click="addRow"
      >
        <IconifyIcon icon="lucide:plus" class="mr-1 size-4" />
        {{ $t('page.advancedQuery.addCondition') }}
      </Button>
    </div>
  </div>
</template>
