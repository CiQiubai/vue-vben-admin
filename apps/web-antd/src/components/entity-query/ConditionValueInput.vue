<script lang="ts" setup>
import type { QueryField, QueryFieldOption, QueryOperatorName } from '#/api';

import { computed } from 'vue';

import { $t } from '@vben/locales';

import { DatePicker, Input, InputNumber, Select } from 'ant-design-vue';

import { BaseData, MultiBaseData } from '#/components/basedata';

defineOptions({ name: 'EntityQueryConditionValue' });

const props = defineProps<{
  field?: QueryField;
  modelValue?: any;
  operator?: QueryOperatorName;
  options?: QueryFieldOption[];
}>();

const emit = defineEmits<{
  'update:modelValue': [value: any];
}>();

const booleanOptions = computed<any[]>(() => [
  { label: $t('page.entityQuery.yes'), value: true },
  { label: $t('page.entityQuery.no'), value: false },
]);

const noValue = computed(
  () => props.operator === 'isNull' || props.operator === 'isNotNull',
);

const isRange = computed(
  () => props.operator === 'between' || props.operator === 'notBetween',
);

const isMultiSelect = computed(
  () => props.operator === 'in' || props.operator === 'notIn',
);

const isReference = computed(
  () => props.field?.type === 'reference' && Boolean(props.field?.reference),
);

const selectOptions = computed<QueryFieldOption[]>(
  () => props.options ?? props.field?.options ?? [],
);

const rangeValues = computed<any[]>(() =>
  Array.isArray(props.modelValue) ? props.modelValue : [],
);

const value = computed({
  get: () => props.modelValue,
  set: (next: any) => emit('update:modelValue', next),
});

function updateRange(index: number, next: any) {
  const values = [...rangeValues.value];
  values[index] = next;
  emit('update:modelValue', values);
}
</script>

<template>
  <div class="w-full min-w-0">
    <span v-if="noValue" class="text-muted-foreground text-sm">
      {{ $t('page.entityQuery.noValue') }}
    </span>

    <div v-else-if="isRange" class="flex w-full min-w-0 items-center gap-1">
      <template v-for="index in [0, 1]" :key="index">
        <span v-if="index === 1" class="text-muted-foreground">~</span>
        <Input
          v-if="['text', 'time'].includes(field?.type ?? '')"
          :value="rangeValues[index]"
          class="min-w-0 flex-1"
          @update:value="(next) => updateRange(index, next)"
        />
        <DatePicker
          v-else-if="field?.type === 'date'"
          :value="rangeValues[index]"
          class="min-w-0 flex-1"
          value-format="YYYY-MM-DD"
          @update:value="(next) => updateRange(index, next)"
        />
        <DatePicker
          v-else-if="field?.type === 'dateTime'"
          :value="rangeValues[index]"
          class="min-w-0 flex-1"
          show-time
          value-format="YYYY-MM-DDTHH:mm:ss"
          @update:value="(next) => updateRange(index, next)"
        />
        <InputNumber
          v-else
          :value="rangeValues[index]"
          class="min-w-0 flex-1"
          @update:value="(next) => updateRange(index, next)"
        />
      </template>
    </div>

    <MultiBaseData
      v-else-if="isReference && isMultiSelect"
      v-model:value="value"
      :entity="field!.reference!.entity"
      :label-field="field!.reference!.labelField"
      :value-field="field!.reference!.valueField"
      size="small"
    />

    <BaseData
      v-else-if="isReference"
      v-model:value="value"
      :entity="field!.reference!.entity"
      :label-field="field!.reference!.labelField"
      :value-field="field!.reference!.valueField"
      size="small"
    />

    <Select
      v-else-if="isMultiSelect"
      v-model:value="value"
      :options="selectOptions"
      class="w-full"
      mode="multiple"
      option-filter-prop="label"
      show-search
    />

    <Select
      v-else-if="field?.type === 'boolean'"
      v-model:value="value"
      :options="booleanOptions"
      class="w-full"
    />

    <Select
      v-else-if="field?.type === 'enum'"
      v-model:value="value"
      :options="selectOptions"
      class="w-full"
      option-filter-prop="label"
      show-search
    />

    <DatePicker
      v-else-if="field?.type === 'date'"
      v-model:value="value"
      class="w-full"
      value-format="YYYY-MM-DD"
    />

    <DatePicker
      v-else-if="field?.type === 'dateTime'"
      v-model:value="value"
      class="w-full"
      show-time
      value-format="YYYY-MM-DDTHH:mm:ss"
    />

    <InputNumber
      v-else-if="field?.type === 'number'"
      v-model:value="value"
      class="w-full"
    />

    <Input
      v-else
      v-model:value="value"
      :placeholder="$t('page.entityQuery.inputPlaceholder')"
    />
  </div>
</template>

<style scoped>
:deep(.ant-input-number) {
  width: 100%;
}
</style>
