import type { QueryRow, QuerySchema } from '#/api';

import { createApp, defineComponent, h, nextTick } from 'vue';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import EntityQueryGrid from './EntityQueryGrid.vue';
import { filterStateStorageKey } from './filter-state-storage';

const {
  getQuerySchemaApi,
  queryEntityApi,
  capturedGrid,
  capturedFilterDialog,
} = vi.hoisted(() => ({
  capturedFilterDialog: {
    apply: undefined as ((state: any) => void) | undefined,
  },
  capturedGrid: {
    clearSort: vi.fn(),
    events: {} as Record<string, any>,
    formSetState: vi.fn(),
    options: {} as Record<string, any>,
    rows: [] as QueryRow[],
  },
  getQuerySchemaApi: vi.fn(),
  queryEntityApi: vi.fn(),
}));

vi.mock('./EntityFilterDialog.vue', () => ({
  __esModule: true,
  default: defineComponent({
    name: 'MockEntityFilterDialog',
    props: ['applied', 'open', 'schema'],
    emits: ['apply', 'close'],
    setup(_props, { emit }) {
      capturedFilterDialog.apply = (state: any) => emit('apply', state);
      return () => h('div', { 'data-testid': 'mock-filter-dialog' });
    },
  }),
}));

vi.mock('#/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/api')>();
  return {
    ...actual,
    getQuerySchemaApi,
    queryEntityApi,
  };
});

vi.mock('#/adapter/vxe-table', () => ({
  useVbenVxeGrid: (config: any) => {
    capturedGrid.events = config.gridEvents ?? {};
    capturedGrid.options = config.gridOptions ?? {};
    const gridApi = {
      formApi: {
        setState: capturedGrid.formSetState,
      },
      grid: {
        clearSort: capturedGrid.clearSort,
      },
      query: async () => {
        const result = await capturedGrid.options.proxyConfig?.ajax?.query?.(
          {
            page: {
              currentPage: 1,
              pageSize: capturedGrid.options.pagerConfig?.pageSize ?? 20,
            },
          },
          {},
        );
        capturedGrid.rows = result?.items ?? [];
        return result;
      },
      setGridOptions: (next: any) => {
        capturedGrid.options = { ...capturedGrid.options, ...next };
      },
    };
    const Grid = defineComponent({
      name: 'MockVxeGrid',
      setup(_props, { slots }) {
        return () =>
          h('div', { 'data-testid': 'mock-vxe-grid' }, [
            slots['toolbar-tools']?.(),
          ]);
      },
    });
    return [Grid, gridApi] as const;
  },
}));

const roleSchema: QuerySchema = {
  defaultColumns: ['name', 'permissionCount'],
  defaultSort: [{ desc: false, field: 'id' }],
  entity: 'role',
  fields: [
    {
      filterable: true,
      isKey: false,
      key: 'name',
      label: '角色名称',
      operators: ['equals', 'contains'],
      quickFilter: false,
      sortable: true,
      type: 'text',
      visible: true,
    },
    {
      filterable: false,
      isKey: false,
      key: 'permissionCount',
      label: '权限数',
      operators: [],
      quickFilter: false,
      sortable: false,
      type: 'number',
      visible: true,
    },
    {
      filterable: true,
      isKey: false,
      key: 'permissions',
      label: '权限',
      operators: ['equals', 'in'],
      quickFilter: false,
      sortable: false,
      type: 'list',
      visible: true,
    },
    {
      filterable: false,
      isKey: false,
      key: 'creatorName',
      label: '创建人',
      operators: [],
      quickFilter: false,
      sortable: false,
      type: 'text',
      visible: true,
    },
  ],
  keyField: 'id',
  keyword: { enabled: true },
  pageSize: { default: 20, max: 200 },
  title: '角色',
};

async function flushPromises() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
    await nextTick();
  }
}

describe('entityQueryGrid', () => {
  let container: HTMLDivElement;
  let unmount: (() => void) | undefined;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
    globalThis.sessionStorage.clear();
    getQuerySchemaApi.mockReset();
    queryEntityApi.mockReset();
    capturedGrid.clearSort.mockReset();
    capturedGrid.formSetState.mockReset();
    capturedGrid.events = {};
    capturedGrid.options = {};
    capturedGrid.rows = [];
    capturedFilterDialog.apply = undefined;
  });

  afterEach(() => {
    unmount?.();
    unmount = undefined;
    container.remove();
    globalThis.sessionStorage.clear();
  });

  function mountGrid(props: Record<string, any>) {
    const app = createApp(EntityQueryGrid, props);
    app.mount(container);
    unmount = () => app.unmount();
  }

  it('sends only visible columns, keyField, and requiredColumns on initial query', async () => {
    getQuerySchemaApi.mockResolvedValue(roleSchema);
    queryEntityApi.mockResolvedValue({
      items: [{ id: '1', name: 'Administrator', permissionCount: 2 }],
      total: 1,
    });

    mountGrid({ entity: 'role', requiredColumns: ['name'] });
    await flushPromises();

    expect(queryEntityApi).toHaveBeenCalledTimes(1);
    expect(queryEntityApi).toHaveBeenCalledWith('role', {
      columns: ['name', 'permissionCount', 'id'],
      page: 1,
      pageSize: 20,
    });
  });

  it('updates requested columns after applying column display settings in filter dialog', async () => {
    getQuerySchemaApi.mockResolvedValue(roleSchema);
    queryEntityApi.mockResolvedValue({
      items: [{ id: '1', name: 'Administrator' }],
      total: 1,
    });

    mountGrid({ entity: 'role', requiredColumns: ['name'] });
    await flushPromises();

    const filterButton = container.querySelector<HTMLButtonElement>(
      '[data-testid="entity-query-filter"]',
    );
    expect(filterButton).not.toBeNull();
    filterButton?.click();

    await vi.waitFor(() => {
      expect(capturedFilterDialog.apply).toBeTypeOf('function');
    });
    capturedFilterDialog.apply?.({
      batch: { fields: ['name'], rows: [] },
      columns: [
        { align: null, fixed: null, key: 'name', visible: false },
        { align: null, fixed: null, key: 'permissionCount', visible: false },
        { align: null, fixed: null, key: 'permissions', visible: false },
        { align: null, fixed: null, key: 'creatorName', visible: true },
      ],
      rows: [],
      sorts: [],
    });

    await vi.waitFor(() => {
      expect(queryEntityApi).toHaveBeenCalledTimes(2);
    });
    expect(queryEntityApi).toHaveBeenLastCalledWith('role', {
      columns: ['creatorName', 'id', 'name'],
      page: 1,
      pageSize: 20,
    });
  });

  it('syncs vxe toolbar custom columns and requeries only when newly visible columns were not loaded', async () => {
    getQuerySchemaApi.mockResolvedValue(roleSchema);
    queryEntityApi.mockResolvedValue({
      items: [{ id: '1', name: 'Administrator', permissionCount: 2 }],
      total: 1,
    });

    mountGrid({ entity: 'role', requiredColumns: ['name'] });
    await flushPromises();
    expect(queryEntityApi).toHaveBeenCalledTimes(1);

    // 仅隐藏已有列：同步到 sessionStorage，但不触发多余网络请求。
    capturedGrid.events.custom?.({
      $table: {
        getTableColumn: () => ({
          collectColumn: [
            { field: 'name', visible: true },
            { field: 'permissionCount', visible: false },
            { field: 'permissions', visible: false },
            { field: 'creatorName', visible: false },
          ],
        }),
      },
      type: 'confirm',
    });
    await flushPromises();

    expect(queryEntityApi).toHaveBeenCalledTimes(1);
    const savedAfterHide = JSON.parse(
      globalThis.sessionStorage.getItem(filterStateStorageKey('role')) ?? '{}',
    );
    expect(
      savedAfterHide.columns.find((c: any) => c.key === 'permissionCount')
        ?.visible,
    ).toBe(false);

    // 勾选原本未加载的 creatorName：同步状态并自动补查一次。
    capturedGrid.events.custom?.({
      $table: {
        getTableColumn: () => ({
          collectColumn: [
            { field: 'name', visible: true },
            { field: 'permissionCount', visible: false },
            { field: 'permissions', visible: false },
            { field: 'creatorName', visible: true },
          ],
        }),
      },
      type: 'confirm',
    });
    await flushPromises();

    expect(queryEntityApi).toHaveBeenCalledTimes(2);
    expect(queryEntityApi).toHaveBeenLastCalledWith('role', {
      columns: ['name', 'creatorName', 'id'],
      page: 1,
      pageSize: 20,
    });
  });
});
