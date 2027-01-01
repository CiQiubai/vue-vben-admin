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

defineOptions({ name: 'EntityQueryFieldDisplaySetting' });

const props = defineProps<{
  fields: QueryField[];
}>();

const columns = defineModel<ColumnSetting[]>('columns', { required: true });

const activeKey = ref<string>();
const moveToOpen = ref(false);
const moveToIndex = ref(1);

const fieldLabelMap = computed(
  () => new Map(props.fields.map((field) => [field.key, field.label] as const)),
);

const activeIndex = computed(() =>
  columns.value.findIndex((column) => column.key === activeKey.value),
);

const activeRow = computed(() =>
  activeIndex.value >= 0 ? columns.value[activeIndex.value] : undefined,
);

const visibleCount = computed(
  () => columns.value.filter((column) => column.visible).length,
);

const hiddenCount = computed(() => columns.value.length - visibleCount.value);

const columnSummary = computed(() => summarizeColumnSettings(columns.value));

const alignOptions = computed(() => [
  { label: $t('page.entityQuery.alignDefault'), value: 'default' },
  { label: $t('page.entityQuery.alignLeft'), value: 'left' },
  { label: $t('page.entityQuery.alignCenter'), value: 'center' },
  { label: $t('page.entityQuery.alignRight'), value: 'right' },
]);

const alignMenuItems = computed(() => [
  { key: 'default', label: $t('page.entityQuery.alignDefault') },
  { key: 'left', label: $t('page.entityQuery.alignLeft') },
  { key: 'center', label: $t('page.entityQuery.alignCenter') },
  { key: 'right', label: $t('page.entityQuery.alignRight') },
]);

function labelOf(key: string) {
  return fieldLabelMap.value.get(key) ?? key;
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
  const index = activeIndex.value;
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

  moveToIndex.value = activeIndex.value + 1;
  moveToOpen.value = true;
}

function applyMoveTo() {
  const index = activeIndex.value;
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
          $t('page.entityQuery.visibleFields', {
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
          {{ $t('page.entityQuery.show') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="setVisible(false)"
        >
          {{ $t('page.entityQuery.hide') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="setFixed(true)"
        >
          {{ $t('page.entityQuery.freeze') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="setFixed(false)"
        >
          {{ $t('page.entityQuery.unfreeze') }}
        </Button>
        <Button
          :disabled="!activeRow || activeIndex <= 0"
          size="small"
          type="link"
          @click="move(-1)"
        >
          {{ $t('page.entityQuery.moveUp') }}
        </Button>
        <Button
          :disabled="!activeRow || activeIndex >= columns.length - 1"
          size="small"
          type="link"
          @click="move(1)"
        >
          {{ $t('page.entityQuery.moveDown') }}
        </Button>
        <Button
          :disabled="!activeRow"
          size="small"
          type="link"
          @click="openMoveTo"
        >
          {{ $t('page.entityQuery.moveTo') }}
        </Button>
        <Dropdown :disabled="!activeRow" trigger="click">
          <Button :disabled="!activeRow" size="small" type="link">
            {{ $t('page.entityQuery.align') }}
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
        <span>{{ $t('page.entityQuery.field') }}</span>
        <span>{{ $t('page.entityQuery.align') }}</span>
        <div class="flex items-center justify-center gap-1">
          <Checkbox
            :checked="columnSummary.allVisible"
            :indeterminate="columnSummary.someVisible"
            :title="$t('page.entityQuery.batchToggle')"
            @change="(event) => toggleAllVisible(Boolean(event.target.checked))"
          />
          <span>{{ $t('page.entityQuery.showColumn') }}</span>
        </div>
        <div class="flex items-center justify-center gap-1">
          <Checkbox
            :checked="columnSummary.allFixed"
            :indeterminate="columnSummary.someFixed"
            :title="$t('page.entityQuery.batchToggle')"
            @change="(event) => toggleAllFixed(Boolean(event.target.checked))"
          />
          <span>{{ $t('page.entityQuery.fixedColumn') }}</span>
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
      :title="$t('page.entityQuery.moveTo')"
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
