<script lang="ts" setup>
import type { MultiBaseDataProps } from './types';

import type { QueryRow } from '#/api';

import { computed, ref, useAttrs, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import {
  Button,
  Dropdown,
  message,
  Popover,
  Spin,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import { normalizeIdList } from './basedata-helpers';
import BaseDataSelectModal from './BaseDataSelectModal.vue';
import { useBaseData } from './use-basedata';

defineOptions({ name: 'MultiBaseData', inheritAttrs: false });

const props = withDefaults(defineProps<MultiBaseDataProps>(), {
  allowClear: true,
  codeField: undefined,
  disabled: false,
  displayFormat: 'name',
  dropdownColumns: undefined,
  dropdownPageSize: 10,
  filters: undefined,
  labelField: undefined,
  maxCount: undefined,
  maxTagCount: undefined,
  modalTitle: undefined,
  modalWidth: 960,
  pageSize: undefined,
  placeholder: undefined,
  readonly: false,
  searchDebounceMs: 250,
  size: 'middle',
  sorts: undefined,
  value: () => [],
  valueField: undefined,
});

const emit = defineEmits<{
  change: [values: string[], records: QueryRow[]];
  'update:value': [values: string[]];
}>();

const attrs = useAttrs();
const inputRef = ref<HTMLInputElement>();
const isFocused = ref(false);
const searchText = ref('');
const modalMounted = ref(false);
const modalInitialKeyword = ref('');

const {
  activeIndex,
  cacheRows,
  cancelPendingSearch,
  dropdownColumns,
  dropdownOpen,
  formatRow,
  getLabelById,
  getRecordById,
  hydrateIds,
  modalOpen,
  moveActive,
  options,
  rowIdOf,
  scheduleSearch,
  searching,
  searchNow,
  total,
} = useBaseData(props);

const selectedIds = computed(() => normalizeIdList(props.value));
const selectedSet = computed(() => new Set(selectedIds.value));
const isInteractive = computed(() => !props.disabled && !props.readonly);

const selectedItems = computed(() =>
  selectedIds.value.map((id) => ({
    id,
    label: getLabelById(id),
    record: getRecordById(id),
  })),
);

const visibleItems = computed(() => {
  if (
    typeof props.maxTagCount === 'number' &&
    props.maxTagCount >= 0 &&
    selectedItems.value.length > props.maxTagCount
  ) {
    return selectedItems.value.slice(0, props.maxTagCount);
  }
  return selectedItems.value;
});

const overflowCount = computed(
  () => selectedItems.value.length - visibleItems.value.length,
);

const resolvedPlaceholder = computed(() =>
  selectedIds.value.length > 0
    ? ''
    : props.placeholder || $t('page.entityQuery.selectPlaceholder'),
);

const isInvalid = computed(
  () =>
    attrs['aria-invalid'] === 'true' ||
    attrs['aria-invalid'] === true ||
    attrs.status === 'error',
);

const inputId = computed(() =>
  typeof attrs.id === 'string' ? attrs.id : undefined,
);
const inputName = computed(() =>
  typeof attrs.name === 'string' ? attrs.name : undefined,
);
const ariaDescribedBy = computed(() =>
  typeof attrs['aria-describedby'] === 'string'
    ? attrs['aria-describedby']
    : undefined,
);
const ariaInvalidAttr = computed(() => attrs['aria-invalid'] as any);
const wrapperStyle = computed(() => attrs.style as any);

const sizeClass = computed(() => {
  switch (props.size) {
    case 'large': {
      return 'min-h-[40px] px-2.5 py-1 text-base';
    }
    case 'small': {
      return 'min-h-[24px] px-1.5 py-0 text-xs';
    }
    default: {
      return 'min-h-[32px] px-2 py-0.5 text-sm';
    }
  }
});

const showClear = computed(
  () =>
    props.allowClear &&
    isInteractive.value &&
    (selectedIds.value.length > 0 || Boolean(searchText.value)),
);

const isMaxReached = computed(() =>
  Boolean(props.maxCount && selectedIds.value.length >= props.maxCount),
);

watch(
  [selectedIds, () => props.entity],
  ([ids]) => {
    if (ids.length > 0) {
      void hydrateIds(ids);
    }
  },
  { immediate: true },
);

function emitSelection(ids: string[]) {
  const normalized = normalizeIdList(ids);
  const records = normalized
    .map((id) => getRecordById(id))
    .filter((row): row is QueryRow => row !== undefined);
  emit('update:value', normalized);
  emit('change', normalized, records);
}

function handleFocus() {
  if (!isInteractive.value) {
    return;
  }

  isFocused.value = true;
  if (!dropdownOpen.value) {
    dropdownOpen.value = true;
    void searchNow(searchText.value);
  }
}

function handleBlur(event: FocusEvent) {
  isFocused.value = false;
  dropdownOpen.value = false;
  searchText.value = '';
  cancelPendingSearch();
  (attrs.onBlur as ((e: FocusEvent) => void) | undefined)?.(event);
}

function handleInput(event: Event) {
  if (!isInteractive.value) {
    return;
  }

  const next = (event.target as HTMLInputElement).value;
  searchText.value = next;
  dropdownOpen.value = true;
  scheduleSearch(next);
}

function toggleOption(row: QueryRow) {
  if (!isInteractive.value) {
    return;
  }

  const id = rowIdOf(row);
  if (!id) {
    return;
  }

  cacheRows([row]);

  if (selectedSet.value.has(id)) {
    emitSelection(selectedIds.value.filter((item) => item !== id));
  } else {
    if (props.maxCount && selectedIds.value.length >= props.maxCount) {
      message.warning($t('page.basedata.maxCountTip', { max: props.maxCount }));
      return;
    }

    emitSelection([...selectedIds.value, id]);
  }

  // 苍穹多选基础资料体验：选中后清空当前搜索词并保持焦点，支持连续多关键字累加选择。
  if (searchText.value) {
    searchText.value = '';
    void searchNow('');
  }
  inputRef.value?.focus();
}

function removeId(id: string) {
  if (!isInteractive.value) {
    return;
  }

  emitSelection(selectedIds.value.filter((item) => item !== id));
}

function handleClear() {
  if (!isInteractive.value) {
    return;
  }

  searchText.value = '';
  cancelPendingSearch();
  emitSelection([]);
  inputRef.value?.focus();
}

function openF7Modal() {
  if (!isInteractive.value) {
    return;
  }

  cancelPendingSearch();
  dropdownOpen.value = false;
  modalInitialKeyword.value = searchText.value.trim();
  modalMounted.value = true;
  modalOpen.value = true;
}

function handleModalConfirm(ids: string[], rows: QueryRow[]) {
  modalOpen.value = false;
  searchText.value = '';
  cacheRows(rows);
  emitSelection(ids);
}

function handleKeydown(event: KeyboardEvent) {
  if (!isInteractive.value) {
    return;
  }

  switch (event.key) {
    case 'ArrowDown': {
      event.preventDefault();
      if (!dropdownOpen.value) {
        dropdownOpen.value = true;
        void searchNow(searchText.value);
        return;
      }
      moveActive(1);
      break;
    }
    case 'ArrowUp': {
      event.preventDefault();
      if (dropdownOpen.value) {
        moveActive(-1);
      }
      break;
    }
    case 'Backspace': {
      if (!searchText.value && selectedIds.value.length > 0) {
        const lastId = selectedIds.value.at(-1);
        if (lastId) {
          removeId(lastId);
        }
      }
      break;
    }
    case 'Enter': {
      if (dropdownOpen.value && activeIndex.value >= 0) {
        const target = options.value[activeIndex.value];
        if (target) {
          event.preventDefault();
          toggleOption(target);
        }
      }
      break;
    }
    case 'Escape': {
      if (dropdownOpen.value) {
        event.preventDefault();
        dropdownOpen.value = false;
        searchText.value = '';
      }
      break;
    }
    case 'F7': {
      event.preventDefault();
      openF7Modal();
      break;
    }
  }
}

function secondaryFieldsOf(row: QueryRow): string {
  const parts = dropdownColumns.value
    .slice(1)
    .map((column) => row[column.key])
    .filter(
      (item) => item !== undefined && item !== null && String(item).trim(),
    )
    .map((item) => String(item).trim());
  return parts.join(' · ');
}

function isOptionDisabled(row: QueryRow): boolean {
  const id = rowIdOf(row);
  return isMaxReached.value && !selectedSet.value.has(id);
}

function focus() {
  inputRef.value?.focus();
}

function blur() {
  inputRef.value?.blur();
}

defineExpose({ blur, focus, openModal: openF7Modal });
</script>

<template>
  <div
    class="multi-basedata-control relative w-full"
    :class="attrs.class"
    :style="wrapperStyle"
  >
    <Dropdown
      :open="dropdownOpen && isInteractive"
      :trigger="[]"
      overlay-class-name="basedata-dropdown-overlay"
      placement="bottomLeft"
    >
      <div
        class="basedata-trigger bg-background flex w-full items-center gap-1 rounded-md border transition-colors"
        :class="[
          sizeClass,
          isFocused
            ? 'border-primary ring-primary/20 ring-2'
            : 'border-input hover:border-primary/70',
          isInvalid ? 'border-destructive ring-destructive/20' : '',
          disabled
            ? 'bg-muted/60 cursor-not-allowed opacity-70'
            : 'cursor-text',
        ]"
        @click="inputRef?.focus()"
      >
        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          <Tag
            v-for="item in visibleItems"
            :key="item.id"
            :closable="isInteractive"
            class="!m-0 max-w-[180px] truncate"
            data-testid="basedata-tag"
            @close.prevent="removeId(item.id)"
            @mousedown.prevent
          >
            {{ item.label }}
          </Tag>

          <Popover
            v-if="overflowCount > 0"
            :title="
              $t('page.basedata.allSelectedTitle', {
                count: selectedItems.length,
              })
            "
            placement="top"
          >
            <template #content>
              <div
                class="flex max-h-[200px] max-w-[320px] flex-wrap gap-1 overflow-y-auto"
                @mousedown.prevent
              >
                <Tag
                  v-for="item in selectedItems"
                  :key="item.id"
                  :closable="isInteractive"
                  class="!m-0"
                  @close.prevent="removeId(item.id)"
                >
                  {{ item.label }}
                </Tag>
              </div>
            </template>
            <Tag
              class="!m-0 cursor-pointer"
              color="blue"
              data-testid="basedata-overflow-tag"
              @mousedown.prevent
            >
              +{{ overflowCount }}
            </Tag>
          </Popover>

          <input
            ref="inputRef"
            :id="inputId"
            :aria-describedby="ariaDescribedBy"
            :aria-invalid="ariaInvalidAttr"
            :disabled="disabled"
            :name="inputName"
            :placeholder="resolvedPlaceholder"
            :readonly="readonly"
            :value="searchText"
            autocomplete="off"
            class="text-foreground placeholder:text-muted-foreground min-w-[48px] flex-1 bg-transparent outline-none disabled:cursor-not-allowed"
            type="text"
            @blur="handleBlur"
            @focus="handleFocus"
            @input="handleInput"
            @keydown="handleKeydown"
          />
        </div>

        <button
          v-if="showClear"
          aria-label="Clear"
          class="text-muted-foreground hover:text-foreground inline-flex shrink-0 items-center justify-center rounded-sm p-0.5 transition-colors"
          tabindex="-1"
          type="button"
          @click.stop="handleClear"
          @mousedown.prevent
        >
          <IconifyIcon icon="lucide:x" class="size-3.5" />
        </button>

        <Tooltip :title="$t('page.basedata.openModalTip')">
          <button
            :aria-label="$t('page.basedata.openModalTip')"
            :disabled="!isInteractive"
            class="text-muted-foreground hover:text-primary inline-flex shrink-0 items-center justify-center rounded-sm p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="basedata-f7-trigger"
            tabindex="-1"
            type="button"
            @click.stop="openF7Modal"
            @mousedown.prevent
          >
            <IconifyIcon icon="lucide:search" class="size-3.5" />
          </button>
        </Tooltip>
      </div>

      <template #overlay>
        <div
          class="basedata-dropdown bg-popover text-popover-foreground min-w-[260px] max-w-[440px] rounded-md border shadow-lg"
          @mousedown.prevent
        >
          <div class="max-h-[260px] overflow-y-auto p-1">
            <div v-if="searching" class="flex items-center justify-center py-6">
              <Spin size="small" />
            </div>

            <div
              v-else-if="options.length === 0"
              class="text-muted-foreground py-6 text-center text-xs"
            >
              {{ $t('page.basedata.empty') }}
            </div>

            <template v-else>
              <button
                v-for="(row, index) in options"
                :key="rowIdOf(row)"
                :disabled="isOptionDisabled(row)"
                class="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                :class="[
                  index === activeIndex
                    ? 'bg-accent text-accent-foreground'
                    : '',
                  selectedSet.has(rowIdOf(row))
                    ? 'bg-primary/10 text-primary font-medium'
                    : '',
                ]"
                data-testid="basedata-option"
                type="button"
                @click="toggleOption(row)"
                @mouseenter="activeIndex = index"
              >
                <div class="min-w-0 flex-1">
                  <div class="truncate">{{ formatRow(row) }}</div>
                  <div
                    v-if="secondaryFieldsOf(row)"
                    class="text-muted-foreground truncate text-xs font-normal"
                  >
                    {{ secondaryFieldsOf(row) }}
                  </div>
                </div>
                <IconifyIcon
                  v-if="selectedSet.has(rowIdOf(row))"
                  icon="lucide:check"
                  class="text-primary size-4 shrink-0"
                />
              </button>
            </template>
          </div>

          <div
            class="bg-muted/30 flex items-center justify-between border-t px-2.5 py-1.5 text-xs"
          >
            <span class="text-muted-foreground">
              {{
                maxCount
                  ? $t('page.basedata.selectedLimit', {
                      count: selectedIds.length,
                      max: maxCount,
                    })
                  : $t('page.basedata.selectedCount', {
                      count: selectedIds.length,
                    })
              }}
              · {{ $t('page.basedata.totalCount', { total }) }}
            </span>
            <Button
              data-testid="basedata-dropdown-more"
              size="small"
              type="link"
              @click="openF7Modal"
            >
              {{ $t('page.basedata.more') }}
            </Button>
          </div>
        </div>
      </template>
    </Dropdown>

    <BaseDataSelectModal
      v-if="modalMounted"
      :code-field="codeField"
      :display-format="displayFormat"
      :entity="entity"
      :filters="filters"
      :initial-keyword="modalInitialKeyword"
      :label-field="labelField"
      :max-count="maxCount"
      :modal-title="modalTitle"
      :modal-width="modalWidth"
      :multiple="true"
      :open="modalOpen"
      :page-size="pageSize"
      :selected-ids="selectedIds"
      :selected-records="
        selectedItems
          .map((item) => item.record)
          .filter((row): row is QueryRow => row !== undefined)
      "
      :sorts="sorts"
      :value-field="valueField"
      @close="modalOpen = false"
      @confirm="handleModalConfirm"
    />
  </div>
</template>
