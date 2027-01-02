import type { BasedataSchema, QueryRow } from '#/api';

import { createApp, defineComponent, h, nextTick } from 'vue';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearBaseDataSchemaCache } from './basedata-helpers';
import BaseDataSelectModal from './BaseDataSelectModal.vue';

const {
  getBasedataSchemaApi,
  queryBasedataApi,
  resolveBasedataApi,
  capturedGrid,
  capturedFilterDialog,
} = vi.hoisted(() => ({
  capturedFilterDialog: {
    apply: undefined as ((state: any) => void) | undefined,
  },
  capturedGrid: {
    events: {} as Record<string, any>,
    options: {} as Record<string, any>,
    page: 1,
    rows: [] as QueryRow[],
    setCheckboxRow: vi.fn(),
    clearCheckboxRow: vi.fn(),
    setRadioRow: vi.fn(),
    clearRadioRow: vi.fn(),
    clearSort: vi.fn(),
  },
  getBasedataSchemaApi: vi.fn(),
  queryBasedataApi: vi.fn(),
  resolveBasedataApi: vi.fn(),
}));

vi.mock('@vben/icons', () => ({
  IconifyIcon: defineComponent({
    name: 'IconifyIcon',
    render: () => h('span'),
  }),
}));

vi.mock('#/components/entity-query/EntityFilterDialog.vue', () => ({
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
    getBasedataSchemaApi,
    queryBasedataApi,
    resolveBasedataApi,
  };
});

vi.mock('#/adapter/vxe-table', () => ({
  useVbenVxeGrid: (config: any) => {
    capturedGrid.events = config.gridEvents ?? {};
    capturedGrid.options = config.gridOptions ?? {};
    const gridApi = {
      grid: {
        clearCheckboxRow: capturedGrid.clearCheckboxRow,
        clearRadioRow: capturedGrid.clearRadioRow,
        clearSort: capturedGrid.clearSort,
        getData: () => capturedGrid.rows,
        setCheckboxRow: capturedGrid.setCheckboxRow,
        setRadioRow: capturedGrid.setRadioRow,
      },
      query: async (page = capturedGrid.page) => {
        capturedGrid.page = page;
        const result = await capturedGrid.options.proxyConfig?.ajax?.query?.({
          page: {
            currentPage: page,
            pageSize: capturedGrid.options.pagerConfig?.pageSize ?? 20,
          },
        });
        capturedGrid.rows = result?.items ?? [];
        return result;
      },
      setGridOptions: (next: any) => {
        capturedGrid.options = { ...capturedGrid.options, ...next };
      },
    };
    const Grid = defineComponent({
      name: 'MockVxeGrid',
      setup() {
        return () => h('div', { 'data-testid': 'mock-vxe-grid' });
      },
    });
    return [Grid, gridApi] as const;
  },
}));

const roleSchema: BasedataSchema = {
  codeField: 'name',
  defaultColumns: ['name'],
  defaultSort: [{ desc: false, field: 'id' }],
  entity: 'role',
  fields: [
    {
      filterable: true,
      isKey: true,
      key: 'id',
      label: 'ID',
      operators: ['equals', 'in'],
      quickFilter: false,
      sortable: true,
      type: 'number',
      visible: true,
    },
    {
      filterable: true,
      isKey: false,
      key: 'name',
      label: '角色名称',
      operators: ['equals', 'contains'],
      quickFilter: true,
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
  ],
  keyField: 'id',
  keyword: { enabled: true },
  nameField: 'name',
  pageSize: { default: 2, max: 200 },
  title: '角色',
};

let cleanup: (() => void) | undefined;

async function flush() {
  await Promise.resolve();
  await nextTick();
  await new Promise<void>((resolve) => setTimeout(resolve, 10));
  await nextTick();
}

beforeEach(() => {
  clearBaseDataSchemaCache();
  getBasedataSchemaApi.mockReset();
  queryBasedataApi.mockReset();
  resolveBasedataApi.mockReset();
  capturedFilterDialog.apply = undefined;
  capturedGrid.setCheckboxRow.mockReset();
  capturedGrid.clearCheckboxRow.mockReset();
  capturedGrid.setRadioRow.mockReset();
  capturedGrid.clearRadioRow.mockReset();
  capturedGrid.page = 1;
  capturedGrid.rows = [];
  getBasedataSchemaApi.mockResolvedValue(roleSchema);
});

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  document.body.innerHTML = '';
});

describe('baseDataSelectModal', () => {
  it('projects only visible columns (+ key/label/code), supports double-click confirm, and re-queries when columns change', async () => {
    const row = { id: '10', name: '财务审核' };
    queryBasedataApi.mockResolvedValue({ items: [row], total: 1 });

    const onConfirm = vi.fn();
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(BaseDataSelectModal, {
          entity: 'role',
          filters: [{ field: 'name', operator: 'contains', value: '财务' }],
          labelField: 'name',
          multiple: false,
          open: true,
          onConfirm,
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };

    await vi.waitFor(() => {
      expect(queryBasedataApi).toHaveBeenCalledWith('role', {
        columns: ['name', 'id'],
        filters: [{ field: 'name', operator: 'contains', value: '财务' }],
        page: 1,
        pageSize: 2,
      });
    });

    // Open filter dialog and enable permissionCount column -> next query includes permissionCount
    const filterBtn = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="basedata-modal-filter"]',
    );
    expect(filterBtn).not.toBeNull();
    filterBtn?.click();

    await vi.waitFor(() => {
      expect(capturedFilterDialog.apply).toBeDefined();
    });

    capturedFilterDialog.apply?.({
      batch: { fields: [], rows: [] },
      columns: [
        { align: null, fixed: null, key: 'name', visible: true },
        { align: null, fixed: null, key: 'permissionCount', visible: true },
      ],
      rows: [],
      sorts: [],
    });

    await vi.waitFor(() => {
      expect(queryBasedataApi).toHaveBeenLastCalledWith('role', {
        columns: ['name', 'permissionCount', 'id'],
        filters: [{ field: 'name', operator: 'contains', value: '财务' }],
        page: 1,
        pageSize: 2,
      });
    });

    capturedGrid.events.cellDblclick({ row });
    expect(onConfirm).toHaveBeenCalledWith(['10'], [row]);
  });

  it('preserves multi-select choices across pages and respects maxCount', async () => {
    const page1 = [
      { id: '1', name: '管理员' },
      { id: '2', name: '审计员' },
    ];
    const page2 = [{ id: '3', name: '访客' }];

    queryBasedataApi.mockImplementation(async (_entity, params) => {
      if (params.page === 2) {
        return { items: page2, total: 3 };
      }
      return { items: page1, total: 3 };
    });

    const onConfirm = vi.fn();
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(BaseDataSelectModal, {
          entity: 'role',
          labelField: 'name',
          maxCount: 2,
          multiple: true,
          open: true,
          selectedIds: ['1'],
          selectedRecords: page1.slice(0, 1),
          onConfirm,
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };

    await vi.waitFor(() => {
      expect(queryBasedataApi).toHaveBeenCalledTimes(1);
    });
    await flush();

    // Check second row on page 1 -> now 2 selected (at maxCount)
    capturedGrid.events.checkboxChange({ checked: true, row: page1[1] });
    await flush();

    // Switch to page 2 and try checking a 3rd row -> rejected by maxCount=2
    await capturedGrid.options.proxyConfig.ajax.query({
      page: { currentPage: 2, pageSize: 2 },
    });
    capturedGrid.rows = page2;
    await flush();

    capturedGrid.events.checkboxChange({ checked: true, row: page2[0] });
    await flush();
    expect(capturedGrid.setCheckboxRow).toHaveBeenCalledWith(page2[0], false);

    // Click Confirm button in modal footer
    const confirmBtn = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="basedata-modal-confirm"]',
    );
    expect(confirmBtn).not.toBeNull();
    confirmBtn?.click();
    await flush();

    expect(onConfirm).toHaveBeenCalledWith(['1', '2'], [page1[0], page1[1]]);

    // Clear selected items and confirm returns empty
    const clearBtn = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="basedata-modal-clear"]',
    );
    clearBtn?.click();
    await flush();
    confirmBtn?.click();
    await flush();

    expect(onConfirm).toHaveBeenLastCalledWith([], []);
  });
});
