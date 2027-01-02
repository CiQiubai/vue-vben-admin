import type { BaseDataCommonProps } from './types';

import type { BasedataSchema, QueryRow } from '#/api';

import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';

import { queryBasedataOptionsApi } from '#/api';

import {
  buildDropdownQueryParams,
  formatBaseDataLabel,
  getRowId,
  hydrateBaseDataRecords,
  loadBaseDataSchema,
  resolveBaseDataFields,
  resolveDropdownColumns,
  resolveDropdownQueryFields,
  resolveHydrateFields,
} from './basedata-helpers';

export function useBaseData(props: BaseDataCommonProps) {
  const schema = ref<BasedataSchema>();
  const recordMap = reactive(new Map<string, QueryRow>());
  const options = ref<QueryRow[]>([]);
  const total = ref(0);
  const searching = ref(false);
  const dropdownOpen = ref(false);
  const modalOpen = ref(false);
  const activeIndex = ref(-1);

  let searchSeq = 0;
  let hydrateSeq = 0;
  let lastSearchedKeyword: string | undefined;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const fieldContext = computed(() =>
    resolveBaseDataFields(schema.value, {
      codeField: props.codeField,
      displayFormat: props.displayFormat,
      labelField: props.labelField,
      valueField: props.valueField,
    }),
  );

  const dropdownColumns = computed(() =>
    resolveDropdownColumns(
      schema.value,
      fieldContext.value,
      props.dropdownColumns,
    ),
  );

  async function ensureSchema() {
    if (!props.entity) {
      schema.value = undefined;
      return undefined;
    }

    if (schema.value?.entity === props.entity) {
      return schema.value;
    }

    try {
      const loaded = await loadBaseDataSchema(props.entity);
      if (props.entity === loaded.entity) {
        schema.value = loaded;
      }
      return loaded;
    } catch {
      return undefined;
    }
  }

  function cacheRows(rows: QueryRow[]) {
    const keyField = fieldContext.value.valueField;
    for (const row of rows) {
      const id = getRowId(row, keyField);
      if (id) {
        recordMap.set(id, row);
      }
    }
  }

  async function hydrateIds(ids: string[]) {
    if (!props.entity || ids.length === 0) {
      return;
    }

    const seq = ++hydrateSeq;
    const loadedSchema = await ensureSchema();
    if (seq !== hydrateSeq) {
      return;
    }

    const context = resolveBaseDataFields(loadedSchema, {
      codeField: props.codeField,
      displayFormat: props.displayFormat,
      labelField: props.labelField,
      valueField: props.valueField,
    });
    const fields = resolveHydrateFields(
      loadedSchema,
      context,
      props.dropdownColumns,
    );

    try {
      await hydrateBaseDataRecords(
        props.entity,
        ids,
        recordMap,
        context.valueField,
        fields,
      );
    } catch {
      // 反查失败时保留 ID 兜底显示，避免中断表单渲染。
    }
  }

  async function searchNow(keyword?: string, optionsArg?: { force?: boolean }) {
    if (!props.entity) {
      options.value = [];
      total.value = 0;
      lastSearchedKeyword = undefined;
      return;
    }

    const normalizedKeyword = (keyword ?? '').trim();
    if (
      !optionsArg?.force &&
      normalizedKeyword === '' &&
      lastSearchedKeyword === '' &&
      options.value.length > 0
    ) {
      return;
    }

    const seq = ++searchSeq;
    searching.value = true;
    try {
      await ensureSchema();
      if (seq !== searchSeq) {
        return;
      }

      const fields = resolveDropdownQueryFields(
        schema.value,
        fieldContext.value,
        dropdownColumns.value,
      );
      const params = buildDropdownQueryParams({
        fields,
        filters: props.filters,
        keyword: normalizedKeyword,
        pageSize: props.dropdownPageSize ?? 10,
        sorts: props.sorts,
      });
      const result = await queryBasedataOptionsApi(props.entity, params);
      if (seq !== searchSeq) {
        return;
      }

      options.value = result.items;
      total.value = result.total;
      lastSearchedKeyword = normalizedKeyword;
      cacheRows(result.items);
      activeIndex.value = result.items.length > 0 ? 0 : -1;
    } catch {
      if (seq === searchSeq) {
        options.value = [];
        total.value = 0;
        lastSearchedKeyword = undefined;
        activeIndex.value = -1;
      }
    } finally {
      if (seq === searchSeq) {
        searching.value = false;
      }
    }
  }

  function scheduleSearch(keyword?: string) {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const delay = props.searchDebounceMs ?? 250;
    if (delay <= 0) {
      void searchNow(keyword);
      return;
    }

    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      void searchNow(keyword);
    }, delay);
  }

  function cancelPendingSearch() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = undefined;
    }
    searchSeq++;
  }

  function formatRow(row: QueryRow): string {
    return formatBaseDataLabel(
      row,
      fieldContext.value,
      props.displayFormat ?? 'name',
    );
  }

  function getLabelById(id: string): string {
    const row = recordMap.get(id);
    return row ? formatRow(row) : id;
  }

  function getRecordById(id: string): QueryRow | undefined {
    return recordMap.get(id);
  }

  function rowIdOf(row: QueryRow): string {
    return getRowId(row, fieldContext.value.valueField);
  }

  function moveActive(delta: number) {
    const count = options.value.length;
    if (count === 0) {
      activeIndex.value = -1;
      return;
    }

    if (activeIndex.value < 0) {
      activeIndex.value = delta > 0 ? 0 : count - 1;
      return;
    }

    activeIndex.value = (activeIndex.value + delta + count) % count;
  }

  watch(
    () =>
      [
        props.entity,
        props.filters,
        props.sorts,
        props.codeField,
        props.labelField,
        props.dropdownColumns,
      ] as const,
    ([nextEntity], [prevEntity]) => {
      cancelPendingSearch();
      lastSearchedKeyword = undefined;
      if (nextEntity !== prevEntity) {
        schema.value = undefined;
        recordMap.clear();
      }
      options.value = [];
      total.value = 0;
      activeIndex.value = -1;
    },
  );

  onBeforeUnmount(() => {
    cancelPendingSearch();
  });

  return {
    activeIndex,
    cacheRows,
    cancelPendingSearch,
    dropdownColumns,
    dropdownOpen,
    ensureSchema,
    fieldContext,
    formatRow,
    getLabelById,
    getRecordById,
    hydrateIds,
    modalOpen,
    moveActive,
    options,
    recordMap,
    rowIdOf,
    scheduleSearch,
    schema,
    searching,
    searchNow,
    total,
  };
}
