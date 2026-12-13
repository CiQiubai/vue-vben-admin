<script lang="ts" setup>
import type { ColumnSetting } from './filter-expression';

import type { QueryField } from '#/api';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import {
  Button,
  Checkbox,
  Dropdown,
  InputNumber,
  Menu,
  Modal,
  Select,
} from 'ant-design-vue';

import {
  setAllColumnsFixed,
  setAllColumnsVisible,
  summarizeColumnSettings,
} from './column-settings';

defineOptions({ name: 'AdvancedQueryFieldDisplaySetting' });

const props = defineProps<{
  fields: QueryField[];
}>();

const columns = defineModel<ColumnSetting[]>('columns', { required: true });

const activeKey = ref<string>();
const moveToOpen = ref(false);
const moveToIndex = ref(1);

const activeRow = computed(() =>
  columns.value.find((column) => column.key === activeKey.value),
);

const visibleCount = computed(
  () => columns.value.filter((column) => column.visible).length,
);

const hiddenCount = computed(() => columns.value.length - visibleCount.value);

const columnSummary = computed(() => summarizeColumnSettings(columns.value));

const alignOptions = computed(() => [
  { label: $t('page.advancedQuery.alignDefault'), value: 'default' },
  { label: $t('page.advancedQuery.alignLeft'), value: 'left' },
  { label: $t('page.advancedQuery.alignCenter'), value: 'center' },
  { label: $t('page.advancedQuery.alignRight'), value: 'right' },
]);

const alignMenuItems = computed(() => [
  { key: 'default', label: $t('page.advancedQuery.alignDefault') },
  { key: 'left', label: $t('page.advancedQuery.alignLeft') },
  { key: 'center', label: $t('page.advancedQuery.alignCenter') },
  { key: 'right', label: $t('page.advancedQuery.alignRight') },
]);

function labelOf(key: string) {
  return props.fields.find((field) => field.key === key)?.label ?? key;
}

function activeIndex() {
  return columns.value.findIndex((column) => column.key === activeKey.value);
}

function setVisible(visible: boolean) {
  if (activeRow.value) {
    activeRow.value.visible = visible;
  }
}

function setFixed(fixed: boolean) {
  if (activeRow.value) {
    activeRow.value.fixed = fixed ? 'left' : null;
  }
}

function move(offset: number) {
  const index = activeIndex();
  const target = index + offset;
  if (index < 0 || target < 0 || target >= columns.value.length) {
    return;
  }

  const [row] = columns.value.splice(index, 1);
  if (row) {
    columns.value.splice(target, 0, row);
  }
}

function openMoveTo() {
  if (!activeRow.value) {
    return;
  }

  moveToIndex.value = activeIndex() + 1;
  moveToOpen.value = true;
}

function applyMoveTo() {
  const index = activeIndex();
  const target = Math.min(
    Math.max(moveToIndex.value - 1, 0),
    columns.value.length - 1,
  );
  if (index < 0 || index === target) {
    moveToOpen.value = false;
    return;
  }

  const [row] = columns.value.splice(index, 1);
  if (row) {
    columns.value.splice(target, 0, row);
  }
  moveToOpen.value = false;
}

function applyAlign(key: string) {
  if (!activeRow.value) {
    return;
  }

  activeRow.value.align =
    key === 'default' ? null : (key as 'center' | 'left' | 'right');
}

function onAlignChange(column: ColumnSetting, value: unknown) {
  column.align =
    value === 'default' ? null : (value as 'center' | 'left' | 'right');
}

function onAlignMenuClick(info: { key: number | string }) {
  applyAlign(String(info.key));
}

function onFixedChange(column: ColumnSetting, checked: boolean) {
  column.fixed = checked ? 'left' : null;
}

function toggleAllVisible(checked: boolean) {
  setAllColumnsVisible(columns.value, checked);
}

function toggleAllFixed(checked: boolean) {
  setAllColumnsFixed(columns.value, checked);
}
</script>

<template>
  <div class="flex h-full flex-col gap-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="text-muted-foreground text-xs">
        {{
          $t('page.advancedQuery.visibleFields', {
            hidden: hiddenCount,
            visible: visibleCount,
          })
        }}
      </span>
      <div class="flex flex-wrap items-center gap-1">
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="setVisible(true)"
        >
          {{ $t('page.advancedQuery.show') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="setVisible(false)"
        >
          {{ $t('page.advancedQuery.hide') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="setFixed(true)"
        >
          {{ $t('page.advancedQuery.freeze') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="setFixed(false)"
        >
          {{ $t('page.advancedQuery.unfreeze') }}
        </Button>
        <Button
          :disabled="!activeRow || activeIndex() <= 0"
          size="small"
          type="link"
          @click="move(-1)"
        >
          {{ $t('page.advancedQuery.moveUp') }}
        </Button>
        <Button
          :disabled="!activeRow || activeIndex() >= columns.length - 1"
          size="small"
          type="link"
          @click="move(1)"
        >
          {{ $t('page.advancedQuery.moveDown') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="openMoveTo"
        >
          {{ $t('page.advancedQuery.moveTo') }}
        </Button>
        <Dropdown :disabled="!activeRow" trigger="click">
          <Button :disabled="!activeRow" size="small" type="link">
            {{ $t('page.advancedQuery.align') }}
            <IconifyIcon icon="lucide:chevron-down" class="ml-1 size-3" />
          </Button>
          <template #overlay>
            <Menu :items="alignMenuItems" @click="onAlignMenuClick" />
          </template>
        </Dropdown>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-auto text-sm">
      <div
        class="bg-muted/60 text-muted-foreground grid items-center gap-2 rounded-sm px-2 py-1 text-xs font-medium"
        style="grid-template-columns: 40px minmax(140px, 1fr) 120px 96px 96px"
      >
        <span>#</span>
        <span>{{ $t('page.advancedQuery.field') }}</span>
        <span>{{ $t('page.advancedQuery.align') }}</span>
        <div class="flex items-center justify-center gap-1">
          <Checkbox
            :checked="columnSummary.allVisible"
            :indeterminate="columnSummary.someVisible"
            :title="$t('page.advancedQuery.batchToggle')"
            @change="(event) => toggleAllVisible(Boolean(event.target.checked))"
          />
          <span>{{ $t('page.advancedQuery.showColumn') }}</span>
        </div>
        <div class="flex items-center justify-center gap-1">
          <Checkbox
            :checked="columnSummary.allFixed"
            :indeterminate="columnSummary.someFixed"
            :title="$t('page.advancedQuery.batchToggle')"
            @change="(event) => toggleAllFixed(Boolean(event.target.checked))"
          />
          <span>{{ $t('page.advancedQuery.fixedColumn') }}</span>
        </div>
      </div>

      <div
        v-for="(column, index) in columns"
        :key="column.key"
        class="grid cursor-pointer items-center gap-2 border-b px-2 py-1.5"
        :class="column.key === activeKey ? 'bg-primary/5' : ''"
        style="grid-template-columns: 40px minmax(140px, 1fr) 120px 96px 96px"
        @click="activeKey = column.key"
      >
        <span class="text-muted-foreground text-xs">{{ index + 1 }}</span>
        <span class="truncate">{{ labelOf(column.key) }}</span>
        <Select
          :options="alignOptions"
          :value="column.align ?? 'default'"
          size="small"
          @change="(value) => onAlignChange(column, value)"
        />
        <div class="flex justify-center">
          <Checkbox v-model:checked="column.visible" />
        </div>
        <div class="flex justify-center">
          <Checkbox
            :checked="column.fixed !== null"
            @change="
              (event) => onFixedChange(column, Boolean(event.target.checked))
            "
          />
        </div>
      </div>
    </div>

    <Modal
      v-model:open="moveToOpen"
      :title="$t('page.advancedQuery.moveTo')"
      @ok="applyMoveTo"
    >
      <InputNumber
        v-model:value="moveToIndex"
        :max="columns.length"
        :min="1"
        class="w-full"
      />
    </Modal>
  </div>
</template>
