<script lang="ts" setup>
import type { BaseDataDisplayFormat } from './types';

import type { BasedataSchema, QueryFilter, QueryRow, QuerySort } from '#/api';
import type { EntityFilterState } from '#/components/entity-query/filter-expression';

import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Input, message, Modal, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { queryBasedataApi } from '#/api';
import {
  buildEntityFilters,
  countFilterConditions,
  createDefaultFilterState,
} from '#/components/entity-query/filter-expression';
import { buildEntityGridColumns } from '#/components/entity-query/grid-columns';
import {
  mergeFilters,
  normalizeSort,
  toQueryParams,
} from '#/components/entity-query/query-params';

import {
  formatBaseDataLabel,
  getRowId,
  hydrateBaseDataRecords,
  loadBaseDataSchema,
  normalizeIdList,
  resolveBaseDataFields,
  resolveHydrateFields,
  resolveModalQueryColumns,
} from './basedata-helpers';

defineOptions({ name: 'BaseDataSelectModal' });

const props = withDefaults(
  defineProps<{
    codeField?: string;
    displayFormat?: BaseDataDisplayFormat;
    entity: string;
    filters?: QueryFilter[];
    initialKeyword?: string;
    labelField?: string;
    maxCount?: number;
    modalTitle?: string;
    modalWidth?: number | string;
    multiple?: boolean;
    open: boolean;
    pageSize?: number;
    selectedIds?: string[];
    selectedRecords?: QueryRow[];
    sorts?: QuerySort[];
    valueField?: string;
  }>(),
  {
    codeField: undefined,
    displayFormat: 'name',
    filters: undefined,
    initialKeyword: '',
    labelField: undefined,
    maxCount: undefined,
    modalTitle: undefined,
    modalWidth: 960,
    multiple: false,
    pageSize: undefined,
    selectedIds: () => [],
    selectedRecords: () => [],
    sorts: undefined,
    valueField: undefined,
  },
);

const emit = defineEmits<{
  close: [];
  confirm: [ids: string[], rows: QueryRow[]];
}>();

const EntityFilterDialog = defineAsyncComponent(
  () => import('#/components/entity-query/EntityFilterDialog.vue'),
);

const schema = ref<BasedataSchema>();
const keyword = ref('');
const keywordInputRef = ref<any>();
const applied = ref<EntityFilterState>(createDefaultFilterState());
const filterDialogMounted = ref(false);
const filterDialogOpen = ref(false);
const currentPageRows = ref<QueryRow[]>([]);
const draftSelectedOrder = ref<string[]>([]);
const draftSelectedRecords = ref<Map<string, QueryRow>>(new Map());

const fieldContext = computed(() =>
  resolveBaseDataFields(schema.value, {
    codeField: props.codeField,
    displayFormat: props.displayFormat,
    labelField: props.labelField,
    valueField: props.valueField,
  }),
);

const resolvedTitle = computed(() => {
  if (props.modalTitle) {
    return props.modalTitle;
  }

  return schema.value?.title
    ? `${$t('page.basedata.selectTitle')} - ${schema.value.title}`
    : $t('page.basedata.selectTitle');
});

const entityFilters = computed(() =>
  buildEntityFilters(
    applied.value.rows,
    applied.value.batch,
    schema.value?.fields ?? [],
  ),
);

const filterCount = computed(() => countFilterConditions(entityFilters.value));

const selectedEntries = computed(() =>
  draftSelectedOrder.value.map((id) => {
    const row = draftSelectedRecords.value.get(id);
    return {
      id,
      label: row
        ? formatBaseDataLabel(row, fieldContext.value, props.displayFormat)
        : id,
      row,
    };
  }),
);

const selectedSummaryText = computed(() => {
  const first = selectedEntries.value[0];
  return first
    ? $t('page.basedata.selectedSummary', { label: first.label })
    : '';
});

const selectedCountText = computed(() =>
  props.maxCount
    ? $t('page.basedata.selectedLimit', {
        count: draftSelectedOrder.value.length,
        max: props.maxCount,
      })
    : $t('page.basedata.selectedCount', {
        count: draftSelectedOrder.value.length,
      }),
);

function setDraftSelection(ids: string[], records: Map<string, QueryRow>) {
  draftSelectedOrder.value = ids;
  draftSelectedRecords.value = records;
}

function addDraftRows(rows: QueryRow[]): QueryRow[] {
  const keyField = fieldContext.value.valueField;
  const nextOrder = [...draftSelectedOrder.value];
  const selectedSet = new Set(nextOrder);
  const nextRecords = new Map(draftSelectedRecords.value);
  const overflowRows: QueryRow[] = [];
  let changed = false;

  for (const row of rows) {
    const id = getRowId(row, keyField);
    if (!id) {
      continue;
    }

    if (selectedSet.has(id)) {
      nextRecords.set(id, row);
      changed = true;
      continue;
    }

    if (
      props.multiple &&
      props.maxCount &&
      nextOrder.length >= props.maxCount
    ) {
      overflowRows.push(row);
      continue;
    }

    selectedSet.add(id);
    nextOrder.push(id);
    nextRecords.set(id, row);
    changed = true;
  }

  if (changed) {
    setDraftSelection(nextOrder, nextRecords);
  }

  return overflowRows;
}

function addDraftRow(row: QueryRow): boolean {
  return addDraftRows([row]).length === 0;
}

function removeDraftId(id: string) {
  if (!draftSelectedOrder.value.includes(id)) {
    return;
  }

  const nextRecords = new Map(draftSelectedRecords.value);
  nextRecords.delete(id);
  setDraftSelection(
    draftSelectedOrder.value.filter((item) => item !== id),
    nextRecords,
  );

  const rowOnPage = currentPageRows.value.find(
    (item) => getRowId(item, fieldContext.value.valueField) === id,
  );
  if (rowOnPage) {
    if (props.multiple) {
      gridApi.grid?.setCheckboxRow(rowOnPage, false);
    } else {
      gridApi.grid?.clearRadioRow();
    }
  }
}

function clearDraftSelection() {
  setDraftSelection([], new Map());
  if (props.multiple) {
    gridApi.grid?.clearCheckboxRow();
  } else {
    gridApi.grid?.clearRadioRow();
  }
}

function syncGridSelection(rows: QueryRow[]) {
  const grid = gridApi.grid;
  if (!grid) {
    return;
  }

  const keyField = fieldContext.value.valueField;
  if (props.multiple) {
    grid.clearCheckboxRow();
    const selectedSet = new Set(draftSelectedOrder.value);
    const matched = rows.filter((row) =>
      selectedSet.has(getRowId(row, keyField)),
    );
    if (matched.length > 0) {
      grid.setCheckboxRow(matched, true);
    }
    return;
  }

  grid.clearRadioRow();
  const targetId = draftSelectedOrder.value[0];
  if (!targetId) {
    return;
  }

  const matched = rows.find((row) => getRowId(row, keyField) === targetId);
  if (matched) {
    grid.setRadioRow(matched);
  }
}

const [Grid, gridApi] = useVbenVxeGrid<QueryRow>({
  gridEvents: {
    cellDblclick: ({ row }: any) => {
      if (props.multiple || !row) {
        return;
      }

      const id = getRowId(row, fieldContext.value.valueField);
      if (!id) {
        return;
      }

      emit('confirm', [id], [row]);
    },
    checkboxAll: ({ checked }: any) => {
      if (!props.multiple) {
        return;
      }

      const rows = (gridApi.grid?.getData?.() ??
        currentPageRows.value) as QueryRow[];
      const keyField = fieldContext.value.valueField;

      if (!checked) {
        const pageIds = new Set(rows.map((row) => getRowId(row, keyField)));
        const nextRecords = new Map(draftSelectedRecords.value);
        for (const id of pageIds) {
          nextRecords.delete(id);
        }
        setDraftSelection(
          draftSelectedOrder.value.filter((id) => !pageIds.has(id)),
          nextRecords,
        );
        return;
      }

      const overflowRows = addDraftRows(rows);
      if (overflowRows.length > 0 && props.maxCount) {
        message.warning(
          $t('page.basedata.maxCountTip', { max: props.maxCount }),
        );
        gridApi.grid?.setCheckboxRow(overflowRows, false);
      }
    },
    checkboxChange: ({ checked, row }: any) => {
      if (!props.multiple || !row) {
        return;
      }

      const id = getRowId(row, fieldContext.value.valueField);
      if (!id) {
        return;
      }

      if (!checked) {
        removeDraftId(id);
        return;
      }

      if (!addDraftRow(row) && props.maxCount) {
        message.warning(
          $t('page.basedata.maxCountTip', { max: props.maxCount }),
        );
        gridApi.grid?.setCheckboxRow(row, false);
      }
    },
    radioChange: ({ row }: any) => {
      if (props.multiple || !row) {
        return;
      }

      const id = getRowId(row, fieldContext.value.valueField);
      if (!id) {
        return;
      }

      setDraftSelection([id], new Map([[id, row]]));
    },
  },
  gridOptions: {
    columns: [],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async ({ page, sort }: any) => {
          if (!schema.value) {
            currentPageRows.value = [];
            return { items: [], total: 0 };
          }

          const gridSorts = normalizeSort(sort);
          let sorts: QuerySort[] = [];
          if (gridSorts.length > 0) {
            sorts = gridSorts;
          } else if (applied.value.sorts.length > 0) {
            sorts = applied.value.sorts.map((item) => ({
              desc: item.desc,
              field: item.field,
            }));
          } else if (props.sorts && props.sorts.length > 0) {
            sorts = props.sorts;
          }

          const visibleColumns = applied.value.columns
            .filter((column) => column.visible)
            .map((column) => column.key);
          const columns = resolveModalQueryColumns(
            schema.value,
            fieldContext.value,
            visibleColumns,
          );

          const params = toQueryParams({
            columns,
            filters: mergeFilters(props.filters ?? [], entityFilters.value),
            keyword: keyword.value,
            page: page?.currentPage,
            pageSize:
              page?.pageSize ?? props.pageSize ?? schema.value.pageSize.default,
            sorts,
          });

          const result = await queryBasedataApi(props.entity, params);
          currentPageRows.value = result.items;

          // 把当前页命中的已选记录刷新进草稿缓存，确保展示文案最新。
          const keyField = fieldContext.value.valueField;
          const selectedSet = new Set(draftSelectedOrder.value);
          let updated = false;
          const nextRecords = new Map(draftSelectedRecords.value);
          for (const row of result.items) {
            const id = getRowId(row, keyField);
            if (id && selectedSet.has(id)) {
              nextRecords.set(id, row);
              updated = true;
            }
          }
          if (updated) {
            draftSelectedRecords.value = nextRecords;
          }

          setTimeout(() => {
            syncGridSelection(result.items);
          }, 0);

          return result;
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    sortConfig: { remote: true },
    toolbarConfig: {
      enabled: false,
    },
  },
});

async function initializeModal() {
  if (!props.entity) {
    return;
  }

  keyword.value = props.initialKeyword ?? '';
  currentPageRows.value = [];

  const loaded = await loadBaseDataSchema(props.entity);
  schema.value = loaded;
  applied.value = createDefaultFilterState(loaded);

  const resolvedContext = resolveBaseDataFields(loaded, {
    codeField: props.codeField,
    displayFormat: props.displayFormat,
    labelField: props.labelField,
    valueField: props.valueField,
  });
  const keyField = resolvedContext.valueField;
  const initialIds = normalizeIdList(props.selectedIds);
  const initialIdSet = new Set(initialIds);
  const initialMap = new Map<string, QueryRow>();
  for (const row of props.selectedRecords ?? []) {
    const id = getRowId(row, keyField);
    if (id && initialIdSet.has(id)) {
      initialMap.set(id, row);
    }
  }

  setDraftSelection(initialIds, initialMap);

  const hydrateFields = resolveHydrateFields(loaded, resolvedContext);
  const hydrateTask = initialIds.some((id) => !initialMap.has(id))
    ? hydrateBaseDataRecords(
        props.entity,
        initialIds,
        initialMap,
        keyField,
        hydrateFields,
      )
        .then(() => {
          setDraftSelection(initialIds, new Map(initialMap));
        })
        .catch(() => {
          // 反查失败保留 ID 展示
        })
    : Promise.resolve();

  await nextTick();

  gridApi.setGridOptions({
    checkboxConfig: props.multiple ? { highlight: true } : undefined,
    columns: buildEntityGridColumns(loaded, applied.value.columns, {
      selectionMode: props.multiple ? 'checkbox' : 'radio',
    }),
    pagerConfig: { pageSize: props.pageSize ?? loaded.pageSize.default },
    radioConfig: props.multiple
      ? undefined
      : { highlight: true, trigger: 'row' },
    rowConfig: { isHover: true, keyField },
  });

  await Promise.all([hydrateTask, gridApi.query()]);

  await nextTick();
  keywordInputRef.value?.focus?.();
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      void initializeModal();
    } else {
      filterDialogOpen.value = false;
    }
  },
  { immediate: true },
);

function handleSearch() {
  void gridApi.query();
}

function openFilterDialog() {
  filterDialogMounted.value = true;
  filterDialogOpen.value = true;
}

async function onFilterApply(state: EntityFilterState) {
  applied.value = state;
  filterDialogOpen.value = false;

  if (schema.value) {
    gridApi.setGridOptions({
      columns: buildEntityGridColumns(schema.value, state.columns, {
        selectionMode: props.multiple ? 'checkbox' : 'radio',
      }),
    });
  }

  gridApi.grid?.clearSort?.();
  await gridApi.query();
}

function handleConfirm() {
  const ids = [...draftSelectedOrder.value];
  const rows = ids
    .map((id) => draftSelectedRecords.value.get(id))
    .filter((row): row is QueryRow => row !== undefined);
  emit('confirm', ids, rows);
}
</script>

<template>
  <Modal
    :footer="null"
    :mask-closable="false"
    :open="open"
    :title="resolvedTitle"
    :width="modalWidth"
    centered
    wrap-class-name="basedata-select-modal"
    @cancel="emit('close')"
  >
    <div class="flex h-[560px] flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <Input
            ref="keywordInputRef"
            v-model:value="keyword"
            allow-clear
            class="max-w-[320px]"
            :placeholder="$t('page.basedata.searchPlaceholder')"
            @press-enter="handleSearch"
          >
            <template #prefix>
              <IconifyIcon
                icon="lucide:search"
                class="text-muted-foreground size-4"
              />
            </template>
          </Input>
          <Button type="primary" @click="handleSearch">
            {{ $t('page.basedata.search') }}
          </Button>
          <Button @click="handleSearch">
            <IconifyIcon icon="lucide:refresh-cw" class="mr-1 size-3.5" />
            {{ $t('page.basedata.refresh') }}
          </Button>
        </div>

        <Button
          :type="filterCount > 0 ? 'primary' : 'default'"
          data-testid="basedata-modal-filter"
          @click="openFilterDialog"
        >
          <IconifyIcon icon="lucide:filter" class="mr-1 size-3.5" />
          {{ $t('page.entityQuery.filters') }}
          <span v-if="filterCount > 0" class="ml-1">({{ filterCount }})</span>
        </Button>
      </div>

      <div class="min-h-0 flex-1 overflow-hidden">
        <Grid>
          <template #list="{ row, column }">
            <Tag
              v-for="item in (row as any)[(column as any).field] ?? []"
              :key="String(item)"
              color="blue"
            >
              {{ item }}
            </Tag>
          </template>
        </Grid>
      </div>

      <div
        v-if="multiple"
        class="bg-muted/40 flex flex-col gap-1.5 rounded-md border px-3 py-2"
      >
        <div class="flex items-center justify-between text-xs">
          <span class="text-muted-foreground font-medium">
            {{ selectedCountText }}
          </span>
          <Button
            v-if="selectedEntries.length > 0"
            data-testid="basedata-modal-clear"
            size="small"
            type="link"
            @click="clearDraftSelection"
          >
            {{ $t('page.basedata.clearSelected') }}
          </Button>
        </div>
        <div
          v-if="selectedEntries.length > 0"
          class="flex max-h-[68px] flex-wrap gap-1 overflow-y-auto"
        >
          <Tag
            v-for="entry in selectedEntries"
            :key="entry.id"
            closable
            color="processing"
            @close.prevent="removeDraftId(entry.id)"
          >
            {{ entry.label }}
          </Tag>
        </div>
      </div>

      <div class="flex items-center justify-between border-t pt-3">
        <div class="text-muted-foreground min-w-0 truncate text-xs">
          <span v-if="!multiple && selectedSummaryText">
            {{ selectedSummaryText }}
          </span>
        </div>
        <div class="flex items-center gap-2">
          <Button @click="emit('close')">
            {{ $t('page.basedata.cancel') }}
          </Button>
          <Button
            data-testid="basedata-modal-confirm"
            type="primary"
            @click="handleConfirm"
          >
            {{ $t('page.basedata.confirm') }}
          </Button>
        </div>
      </div>
    </div>

    <EntityFilterDialog
      v-if="filterDialogMounted && schema"
      :applied="applied"
      :open="filterDialogOpen"
      :schema="schema"
      @apply="onFilterApply"
      @close="filterDialogOpen = false"
    />
  </Modal>
</template>
