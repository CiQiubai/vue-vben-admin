<script lang="ts" setup>
import type { BaseDataProps } from './types';

import type { QueryRow } from '#/api';

import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Dropdown, Spin, Tooltip } from 'ant-design-vue';

import { normalizeSingleId } from './basedata-helpers';
import BaseDataSelectModal from './BaseDataSelectModal.vue';
import { useBaseData } from './use-basedata';
import { useBaseDataControl } from './use-basedata-attrs';

defineOptions({ name: 'BaseData', inheritAttrs: false });

const props = withDefaults(defineProps<BaseDataProps>(), {
  allowClear: true,
  codeField: undefined,
  disabled: false,
  displayFormat: 'name',
  dropdownColumns: undefined,
  dropdownPageSize: 10,
  filters: undefined,
  labelField: undefined,
  modalTitle: undefined,
  modalWidth: 960,
  pageSize: undefined,
  placeholder: undefined,
  readonly: false,
  searchDebounceMs: 250,
  size: 'middle',
  sorts: undefined,
  value: undefined,
  valueField: undefined,
});

const emit = defineEmits<{
  change: [value: string | undefined, record: QueryRow | undefined];
  'update:value': [value: string | undefined];
}>();

const inputRef = ref<HTMLInputElement>();
const isFocused = ref(false);
const isTyping = ref(false);
const inputText = ref('');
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

const {
  ariaDescribedBy,
  ariaInvalidAttr,
  attrs,
  inputId,
  inputName,
  isInteractive,
  isInvalid,
  optionItems,
  sizeClass,
  wrapperStyle,
} = useBaseDataControl(props, {
  dropdownColumns,
  formatRow,
  options,
  rowIdOf,
});

const selectedId = computed(() => normalizeSingleId(props.value));

const displayLabel = computed(() =>
  selectedId.value ? getLabelById(selectedId.value) : '',
);

const resolvedPlaceholder = computed(
  () => props.placeholder || $t('page.entityQuery.selectPlaceholder'),
);

const showClear = computed(
  () =>
    props.allowClear &&
    isInteractive.value &&
    Boolean(selectedId.value || (isTyping.value && inputText.value)),
);

watch(
  [selectedId, () => props.entity],
  ([id]) => {
    if (id) {
      void hydrateIds([id]);
    }
    if (!isTyping.value) {
      inputText.value = displayLabel.value;
    }
  },
  { immediate: true },
);

watch(displayLabel, (nextLabel) => {
  if (!isTyping.value) {
    inputText.value = nextLabel;
  }
});

function commitValue(id: string | undefined, record: QueryRow | undefined) {
  if (id && record) {
    cacheRows([record]);
  }
  isTyping.value = false;
  if (record) {
    inputText.value = formatRow(record);
  } else if (id) {
    inputText.value = getLabelById(id);
  } else {
    inputText.value = '';
  }
  dropdownOpen.value = false;
  emit('update:value', id);
  emit('change', id, record);
}

function handleFocus() {
  if (!isInteractive.value) {
    return;
  }

  isFocused.value = true;
  if (!dropdownOpen.value) {
    dropdownOpen.value = true;
    void searchNow('');
  }
}

function handleBlur(event: FocusEvent) {
  isFocused.value = false;
  isTyping.value = false;
  dropdownOpen.value = false;
  cancelPendingSearch();
  inputText.value = displayLabel.value;
  (attrs.onBlur as ((e: FocusEvent) => void) | undefined)?.(event);
}

function handleInput(event: Event) {
  if (!isInteractive.value) {
    return;
  }

  const next = (event.target as HTMLInputElement).value;
  inputText.value = next;
  isTyping.value = true;
  dropdownOpen.value = true;
  scheduleSearch(next);
}

function selectOption(row: QueryRow) {
  if (!isInteractive.value) {
    return;
  }

  const id = rowIdOf(row);
  if (!id) {
    return;
  }

  commitValue(id, row);
}

function handleClear() {
  if (!isInteractive.value) {
    return;
  }

  cancelPendingSearch();
  commitValue(undefined, undefined);
  inputRef.value?.focus();
}

function openF7Modal() {
  if (!isInteractive.value) {
    return;
  }

  cancelPendingSearch();
  dropdownOpen.value = false;
  modalInitialKeyword.value = isTyping.value ? inputText.value.trim() : '';
  modalMounted.value = true;
  modalOpen.value = true;
}

function handleModalConfirm(ids: string[], rows: QueryRow[]) {
  modalOpen.value = false;
  const id = ids[0];
  const row = rows[0];
  if (row) {
    cacheRows([row]);
  }
  commitValue(id, row);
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
        void searchNow(isTyping.value ? inputText.value : '');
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
    case 'Enter': {
      if (dropdownOpen.value && activeIndex.value >= 0) {
        const target = options.value[activeIndex.value];
        if (target) {
          event.preventDefault();
          selectOption(target);
        }
      }
      break;
    }
    case 'Escape': {
      if (dropdownOpen.value) {
        event.preventDefault();
        dropdownOpen.value = false;
        isTyping.value = false;
        inputText.value = displayLabel.value;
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
    class="basedata-control relative w-full"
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
        <input
          ref="inputRef"
          :id="inputId"
          :aria-describedby="ariaDescribedBy"
          :aria-invalid="ariaInvalidAttr"
          :disabled="disabled"
          :name="inputName"
          :placeholder="resolvedPlaceholder"
          :readonly="readonly"
          :value="inputText"
          autocomplete="off"
          class="text-foreground placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent outline-none disabled:cursor-not-allowed"
          type="text"
          @blur="handleBlur"
          @focus="handleFocus"
          @input="handleInput"
          @keydown="handleKeydown"
        />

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
                v-for="(item, index) in optionItems"
                :key="item.id"
                class="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-sm transition-colors"
                :class="[
                  index === activeIndex
                    ? 'bg-accent text-accent-foreground'
                    : '',
                  item.id === selectedId
                    ? 'bg-primary/10 text-primary font-medium'
                    : '',
                ]"
                data-testid="basedata-option"
                type="button"
                @click="selectOption(item.row)"
                @mouseenter="activeIndex = index"
              >
                <div class="min-w-0 flex-1">
                  <div class="truncate">{{ item.label }}</div>
                  <div
                    v-if="item.secondary"
                    class="text-muted-foreground truncate text-xs font-normal"
                  >
                    {{ item.secondary }}
                  </div>
                </div>
                <IconifyIcon
                  v-if="item.id === selectedId"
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
              {{ $t('page.basedata.totalCount', { total }) }}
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
      :modal-title="modalTitle"
      :modal-width="modalWidth"
      :multiple="false"
      :open="modalOpen"
      :page-size="pageSize"
      :selected-ids="selectedId ? [selectedId] : []"
      :selected-records="
        selectedId && getRecordById(selectedId)
          ? [getRecordById(selectedId)!]
          : []
      "
      :sorts="sorts"
      :value-field="valueField"
      @close="modalOpen = false"
      @confirm="handleModalConfirm"
    />
  </div>
</template>
