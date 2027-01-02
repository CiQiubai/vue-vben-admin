<script lang="ts" setup>
import type { EntityFilterState } from './filter-expression';

import type { VbenFormSchema } from '#/adapter/form';
import type { QueryField, QueryRow, QuerySchema } from '#/api';

import { computed, defineAsyncComponent, onMounted, ref, useSlots } from 'vue';

import { $t } from '@vben/locales';

import { Button, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getQuerySchemaApi, queryEntityApi } from '#/api';

import {
  buildEntityFilters,
  countFilterConditions,
  createDefaultFilterState,
} from './filter-expression';
import { loadFilterState, saveFilterState } from './filter-state-storage';
import {
  buildEntityGridColumns,
  resolveGridQueryColumns,
  syncColumnsFromGrid,
} from './grid-columns';
import {
  buildQuickFilters,
  normalizeSort,
  toQueryParams,
} from './query-params';

defineOptions({ name: 'EntityQueryGrid' });

const props = defineProps<{
  entity: string;
  pageSize?: number;
  requiredColumns?: string[];
  title?: string;
}>();

const EntityFilterDialog = defineAsyncComponent(
  () => import('./EntityFilterDialog.vue'),
);

const slots = useSlots();
const schema = ref<QuerySchema>();
const dialogMounted = ref(false);
const dialogOpen = ref(false);
const applied = ref<EntityFilterState>(createDefaultFilterState());
const loadedColumns = ref<Set<string>>(new Set());

const tableTitle = computed(() => props.title ?? schema.value?.title ?? '');

const entityFilters = computed(() =>
  buildEntityFilters(
    applied.value.rows,
    applied.value.batch,
    schema.value?.fields ?? [],
  ),
);

const filterCount = computed(() => countFilterConditions(entityFilters.value));

const [Grid, gridApi] = useVbenVxeGrid<QueryRow>({
  formOptions: {
    schema: [],
  },
  gridEvents: {
    custom: ({ $table, type }: any) => {
      if (!schema.value || (type !== 'confirm' && type !== 'reset')) {
        return;
      }

      const tableColumns = $table?.getTableColumn?.()?.collectColumn ?? [];
      if (tableColumns.length === 0) {
        return;
      }

      const nextColumns = syncColumnsFromGrid(
        applied.value.columns,
        tableColumns,
      );
      applied.value = {
        ...applied.value,
        columns: nextColumns,
      };
      saveFilterState(props.entity, applied.value);

      const requiredNow = resolveGridQueryColumns(
        schema.value,
        nextColumns,
        props.requiredColumns,
      );
      if (requiredNow.some((key) => !loadedColumns.value.has(key))) {
        void gridApi.query();
      }
    },
  },
  gridOptions: {
    columns: [],
    pagerConfig: {},
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async ({ page, sort }: any, formValues: Record<string, any>) => {
          if (!schema.value) {
            return { items: [], total: 0 };
          }

          const quickFilters = buildQuickFilters(
            schema.value.fields,
            formValues ?? {},
          );

          const gridSorts = normalizeSort(sort);
          const sorts =
            gridSorts.length > 0
              ? gridSorts
              : applied.value.sorts.map((item) => ({
                  desc: item.desc,
                  field: item.field,
                }));

          const columns = resolveGridQueryColumns(
            schema.value,
            applied.value.columns,
            props.requiredColumns,
          );

          const params = toQueryParams({
            columns,
            filters: entityFilters.value,
            keyword: formValues?.keyword,
            page: page?.currentPage,
            pageSize:
              page?.pageSize ?? props.pageSize ?? schema.value.pageSize.default,
            quickFilters,
            sorts,
          });

          const result = await queryEntityApi(props.entity, params);
          loadedColumns.value = new Set(columns);
          return result;
        },
      },
    },
    rowConfig: { keyField: 'id' },
    toolbarConfig: {
      custom: true,
      export: false,
      refresh: true,
      search: true,
      zoom: true,
    },
  },
});

onMounted(async () => {
  const loaded = await getQuerySchemaApi(props.entity);
  schema.value = loaded;
  // 列表页未开启缓存，返回时会重新挂载，需从会话中恢复上次应用的过滤条件。
  applied.value = loadFilterState(props.entity, loaded);

  gridApi.setGridOptions({
    columns: buildEntityGridColumns(loaded, applied.value.columns, {
      hasAction: Boolean(slots.action),
    }),
    pagerConfig: { pageSize: props.pageSize ?? loaded.pageSize.default },
    rowConfig: { keyField: loaded.keyField },
  });

  gridApi.formApi.setState({ schema: buildQuickSchema(loaded) });

  await gridApi.query();
});

function buildQuickSchema(querySchema: QuerySchema): VbenFormSchema[] {
  const formSchema: VbenFormSchema[] = [];

  if (querySchema.keyword.enabled) {
    formSchema.push({
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.keywordPlaceholder'),
      },
      fieldName: 'keyword',
      label: $t('page.system.keyword'),
    });
  }

  for (const field of querySchema.fields) {
    if (!field.quickFilter) {
      continue;
    }

    formSchema.push({
      component: componentOf(field),
      componentProps: componentPropsOf(field),
      fieldName: field.key,
      label: field.label,
    });
  }

  return formSchema;
}

function componentOf(field: QueryField) {
  if (field.type === 'reference' || field.reference) {
    return 'MultiBaseData';
  }

  switch (field.type) {
    case 'boolean': {
      return 'Select';
    }
    case 'date':
    case 'dateTime': {
      return 'RangePicker';
    }
    case 'number': {
      return 'InputNumber';
    }
    default: {
      return 'Input';
    }
  }
}

function componentPropsOf(field: QueryField) {
  if (field.reference) {
    return {
      entity: field.reference.entity,
      labelField: field.reference.labelField,
      placeholder: $t('page.entityQuery.selectPlaceholder'),
      valueField: field.reference.valueField,
    };
  }

  switch (field.type) {
    case 'boolean': {
      return {
        options: [
          { label: $t('page.entityQuery.yes'), value: true },
          { label: $t('page.entityQuery.no'), value: false },
        ],
        placeholder: $t('page.entityQuery.selectPlaceholder'),
      };
    }
    case 'date': {
      return {
        valueFormat: 'YYYY-MM-DD',
      };
    }
    case 'dateTime': {
      return {
        showTime: true,
        valueFormat: 'YYYY-MM-DDTHH:mm:ss',
      };
    }
    default: {
      return {
        placeholder: $t('page.entityQuery.inputPlaceholder'),
      };
    }
  }
}

async function onFilterApply(state: EntityFilterState) {
  applied.value = state;
  saveFilterState(props.entity, state);
  dialogOpen.value = false;

  if (schema.value) {
    gridApi.setGridOptions({
      columns: buildEntityGridColumns(schema.value, state.columns, {
        hasAction: Boolean(slots.action),
      }),
    });
  }

  gridApi.grid?.clearSort?.();
  await gridApi.query();
}

function openFilterDialog() {
  dialogMounted.value = true;
  dialogOpen.value = true;
}

/** 供 action 插槽在删除等操作后刷新列表。 */
function refreshGrid() {
  return gridApi.query();
}
</script>

<template>
  <div class="flex size-full flex-col gap-2">
    <div class="min-h-0 flex-1">
      <Grid :table-title="tableTitle">
        <template #toolbar-tools>
          <div class="flex items-center gap-2">
            <slot name="toolbar-tools"></slot>
            <Button
              :type="filterCount > 0 ? 'primary' : 'default'"
              data-testid="entity-query-filter"
              @click="openFilterDialog"
            >
              {{ $t('page.entityQuery.filters') }}
              <span v-if="filterCount > 0">({{ filterCount }})</span>
            </Button>
          </div>
        </template>

        <template #list="{ row, column }">
          <Tag
            v-for="item in (row as any)[(column as any).field] ?? []"
            :key="String(item)"
            color="blue"
          >
            {{ item }}
          </Tag>
        </template>

        <template #action="{ row }">
          <slot name="action" :refresh="refreshGrid" :row="row"></slot>
        </template>
      </Grid>
    </div>

    <EntityFilterDialog
      v-if="dialogMounted && schema"
      :applied="applied"
      :open="dialogOpen"
      :schema="schema"
      @apply="onFilterApply"
      @close="dialogOpen = false"
    />
  </div>
</template>
