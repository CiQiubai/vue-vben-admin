<script lang="ts" setup>
import type { AdvancedFilterState, ColumnSetting } from './filter-expression';

import type { VbenFormSchema } from '#/adapter/form';
import type { QueryField, QueryRow, QuerySchema } from '#/api';

import { computed, onMounted, ref, useSlots } from 'vue';

import { $t } from '@vben/locales';

import { Button, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getQuerySchemaApi, queryEntityApi } from '#/api';

import AdvancedFilterDialog from './AdvancedFilterDialog.vue';
import {
  buildAdvancedFilter,
  countFilterConditions,
  createDefaultFilterState,
} from './filter-expression';
import { loadFilterState, saveFilterState } from './filter-state-storage';
import {
  buildQuickFilters,
  normalizeSort,
  toQueryParams,
} from './query-params';

defineOptions({ name: 'AdvancedQueryGrid' });

const props = defineProps<{
  entity: string;
  pageSize?: number;
  title?: string;
}>();

const slots = useSlots();
const schema = ref<QuerySchema>();
const dialogOpen = ref(false);
const applied = ref<AdvancedFilterState>(createDefaultFilterState());

const tableTitle = computed(() => props.title ?? schema.value?.title ?? '');

const advancedFilter = computed(() =>
  buildAdvancedFilter(
    applied.value.rows,
    applied.value.batch,
    schema.value?.fields ?? [],
  ),
);

const filterCount = computed(() => countFilterConditions(advancedFilter.value));

const [Grid, gridApi] = useVbenVxeGrid<QueryRow>({
  formOptions: {
    schema: [],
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

          const params = toQueryParams({
            advancedFilter: advancedFilter.value,
            keyword: formValues?.keyword,
            page: page?.currentPage,
            pageSize:
              page?.pageSize ?? props.pageSize ?? schema.value.pageSize.default,
            quickFilters,
            sorts,
          });

          return await queryEntityApi(props.entity, params);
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
    columns: buildColumns(loaded, applied.value.columns),
    pagerConfig: { pageSize: props.pageSize ?? loaded.pageSize.default },
    rowConfig: { keyField: loaded.keyField },
  });

  gridApi.formApi.setState({ schema: buildQuickSchema(loaded) });

  await gridApi.query();
});

function buildColumns(querySchema: QuerySchema, settings: ColumnSetting[]) {
  const fieldMap = new Map(
    querySchema.fields.map((field) => [field.key, field] as const),
  );

  const columns: any[] = settings
    .map((setting) => {
      const field = fieldMap.get(setting.key);
      if (!field) {
        return undefined;
      }

      return {
        align: setting.align ?? undefined,
        field: field.key,
        fixed: setting.fixed ?? undefined,
        formatter: buildFormatter(field),
        minWidth: widthOf(field),
        slots: field.type === 'list' ? { default: 'list' } : undefined,
        sortable: field.sortable,
        title: field.label,
        visible: setting.visible,
      };
    })
    .filter(
      (column): column is NonNullable<typeof column> => column !== undefined,
    );

  if (slots.action) {
    columns.push({
      align: 'center',
      fixed: 'right',
      slots: { default: 'action' },
      title: $t('page.system.action'),
      width: 160,
    });
  }

  return columns;
}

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
  switch (field.type) {
    case 'boolean': {
      return 'Select';
    }
    case 'date':
    case 'dateTime': {
      return 'RangePicker';
    }
    case 'enum':
    case 'reference': {
      return 'Select';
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
  switch (field.type) {
    case 'boolean': {
      return {
        options: [
          { label: $t('page.advancedQuery.yes'), value: true },
          { label: $t('page.advancedQuery.no'), value: false },
        ],
        placeholder: $t('page.advancedQuery.selectPlaceholder'),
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
    case 'enum': {
      return {
        mode: 'multiple',
        options: field.options ?? [],
        placeholder: $t('page.advancedQuery.selectPlaceholder'),
      };
    }
    case 'reference': {
      return {
        mode: 'multiple',
        options: [],
        placeholder: $t('page.advancedQuery.selectPlaceholder'),
      };
    }
    default: {
      return {
        placeholder: $t('page.advancedQuery.inputPlaceholder'),
      };
    }
  }
}

function buildFormatter(field: QueryField) {
  switch (field.type) {
    case 'boolean': {
      return ({ cellValue }: any) =>
        cellValue ? $t('page.advancedQuery.yes') : $t('page.advancedQuery.no');
    }
    case 'date': {
      return ({ cellValue }: any) =>
        cellValue ? String(cellValue).slice(0, 10) : '';
    }
    case 'dateTime': {
      return ({ cellValue }: any) =>
        cellValue ? String(cellValue).replace('T', ' ').slice(0, 19) : '';
    }
    case 'enum': {
      const labels = new Map(
        (field.options ?? []).map((option) => [option.value, option.label]),
      );
      return ({ cellValue }: any) => labels.get(cellValue) ?? cellValue;
    }
    default: {
      return undefined;
    }
  }
}

function widthOf(field: QueryField) {
  switch (field.type) {
    case 'boolean': {
      return 100;
    }
    case 'dateTime': {
      return 180;
    }
    case 'list': {
      return 180;
    }
    case 'number': {
      return 120;
    }
    default: {
      return 160;
    }
  }
}

async function onFilterApply(state: AdvancedFilterState) {
  applied.value = state;
  saveFilterState(props.entity, state);
  dialogOpen.value = false;

  if (schema.value) {
    gridApi.setGridOptions({
      columns: buildColumns(schema.value, state.columns),
    });
  }

  gridApi.grid?.clearSort?.();
  await gridApi.query();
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
              @click="dialogOpen = true"
            >
              {{ $t('page.advancedQuery.filters') }}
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

    <AdvancedFilterDialog
      :applied="applied"
      :open="dialogOpen"
      :schema="schema"
      @apply="onFilterApply"
      @close="dialogOpen = false"
    />
  </div>
</template>
