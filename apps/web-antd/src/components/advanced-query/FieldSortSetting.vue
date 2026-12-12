<script lang="ts" setup>
import type { SortSetting } from './filter-expression';

import type { QueryField } from '#/api';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Select } from 'ant-design-vue';

import { MAX_SORT_FIELDS } from './filter-expression';

defineOptions({ name: 'AdvancedQueryFieldSortSetting' });

const props = defineProps<{
  fields: QueryField[];
  /** 主键字段始终按默认排序处理，不参与排序配置。 */
  keyField?: string;
}>();

const sorts = defineModel<SortSetting[]>('sorts', { required: true });

const activeIndex = ref<number>(-1);

const activeRow = computed(() => sorts.value[activeIndex.value]);

const sortableFields = computed(() =>
  props.fields.filter(
    (field) => field.sortable && field.key !== props.keyField,
  ),
);

const directionOptions = computed(() => [
  { label: $t('page.advancedQuery.sortAsc'), value: 'asc' },
  { label: $t('page.advancedQuery.sortDesc'), value: 'desc' },
]);

function fieldOptions(index: number) {
  const current = sorts.value[index]?.field;
  return sortableFields.value.map((field) => ({
    disabled:
      field.key !== current &&
      sorts.value.some((sort) => sort.field === field.key),
    label: field.label,
    value: field.key,
  }));
}

function addRow() {
  if (sorts.value.length >= MAX_SORT_FIELDS) {
    return;
  }

  const unused = sortableFields.value.find(
    (field) => !sorts.value.some((sort) => sort.field === field.key),
  );
  if (!unused) {
    return;
  }

  sorts.value.push({ desc: false, field: unused.key });
  activeIndex.value = sorts.value.length - 1;
}

function removeActiveRow() {
  if (activeIndex.value < 0) {
    return;
  }

  removeRow(activeIndex.value);
}

function removeRow(index: number) {
  sorts.value.splice(index, 1);
  activeIndex.value = Math.min(activeIndex.value, sorts.value.length - 1);
}

function move(offset: number) {
  const target = activeIndex.value + offset;
  if (activeIndex.value < 0 || target < 0 || target >= sorts.value.length) {
    return;
  }

  const [row] = sorts.value.splice(activeIndex.value, 1);
  if (row) {
    sorts.value.splice(target, 0, row);
  }
  activeIndex.value = target;
}

function onDirectionChange(index: number, value: unknown) {
  const setting = sorts.value[index];
  if (setting) {
    setting.desc = value === 'desc';
  }
}
</script>

<template>
  <div class="flex h-full flex-col gap-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="text-muted-foreground text-xs">
        {{ $t('page.advancedQuery.sortHint', { max: MAX_SORT_FIELDS }) }}
      </span>
      <div class="flex items-center gap-1">
        <Button
          :disabled="sorts.length >= MAX_SORT_FIELDS"
          size="small"
          type="link"
          @click="addRow"
        >
          {{ $t('page.advancedQuery.addRow') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="removeActiveRow"
        >
          {{ $t('page.advancedQuery.removeRow') }}
        </Button>
        <Button
          :disabled="!activeRow || activeIndex <= 0"
          size="small"
          type="link"
          @click="move(-1)"
        >
          {{ $t('page.advancedQuery.moveUp') }}
        </Button>
        <Button
          :disabled="!activeRow || activeIndex >= sorts.length - 1"
          size="small"
          type="link"
          @click="move(1)"
        >
          {{ $t('page.advancedQuery.moveDown') }}
        </Button>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-auto text-sm">
      <div
        class="bg-muted/60 text-muted-foreground grid items-center gap-2 rounded-sm px-2 py-1 text-xs font-medium"
        style="grid-template-columns: 40px minmax(180px, 1fr) 140px 32px"
      >
        <span>#</span>
        <span>{{ $t('page.advancedQuery.field') }}</span>
        <span>{{ $t('page.advancedQuery.sortType') }}</span>
        <span></span>
      </div>

      <div
        v-for="(sort, index) in sorts"
        :key="sort.field"
        class="grid cursor-pointer items-center gap-2 border-b px-2 py-1.5"
        :class="index === activeIndex ? 'bg-primary/5' : ''"
        style="grid-template-columns: 40px minmax(180px, 1fr) 140px 32px"
        @click="activeIndex = index"
      >
        <span class="text-muted-foreground text-xs">{{ index + 1 }}</span>
        <Select
          :options="fieldOptions(index)"
          :value="sort.field"
          option-filter-prop="label"
          show-search
          size="small"
          @change="(value) => (sort.field = value as string)"
        />
        <Select
          :options="directionOptions"
          :value="sort.desc ? 'desc' : 'asc'"
          size="small"
          @change="(value) => onDirectionChange(index, value)"
        />
        <Button danger size="small" type="text" @click.stop="removeRow(index)">
          <IconifyIcon icon="lucide:trash-2" class="size-4" />
        </Button>
      </div>

      <div
        v-if="sorts.length === 0"
        class="text-muted-foreground flex flex-col items-center gap-1 py-6 text-center text-xs"
      >
        <span>{{ $t('page.advancedQuery.sortEmpty') }}</span>
        <Button
          :disabled="sortableFields.length === 0"
          size="small"
          type="link"
          @click="addRow"
        >
          {{ $t('page.advancedQuery.addRow') }}
        </Button>
      </div>
    </div>
  </div>
</template>
