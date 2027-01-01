import type { QuerySchema } from '#/api';

import { createApp, h, nextTick, ref } from 'vue';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearBaseDataSchemaCache } from './basedata-helpers';
import MultiBaseData from './MultiBaseData.vue';

const { getQuerySchemaApi, queryEntityApi } = vi.hoisted(() => ({
  getQuerySchemaApi: vi.fn(),
  queryEntityApi: vi.fn(),
}));

vi.mock('@vben/icons', () => ({
  IconifyIcon: () => h('span'),
}));

vi.mock('#/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/api')>();
  return {
    ...actual,
    getQuerySchemaApi,
    queryEntityApi,
  };
});

const roleSchema: QuerySchema = {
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
  ],
  keyField: 'id',
  keyword: { enabled: true },
  pageSize: { default: 20, max: 200 },
  title: '角色',
};

let cleanup: (() => void) | undefined;

async function flush() {
  await Promise.resolve();
  await nextTick();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

beforeEach(() => {
  clearBaseDataSchemaCache();
  getQuerySchemaApi.mockReset();
  queryEntityApi.mockReset();
  getQuerySchemaApi.mockResolvedValue(roleSchema);
});

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  document.body.innerHTML = '';
});

function queryInput(root: ParentNode): HTMLInputElement {
  const el = root.querySelector<HTMLInputElement>('input');
  if (!el) {
    throw new Error('Input element not found');
  }
  return el;
}

function queryButton(root: ParentNode, selector: string): HTMLButtonElement {
  const el = root.querySelector<HTMLButtonElement>(selector);
  if (!el) {
    throw new Error(`Button not found: ${selector}`);
  }
  return el;
}

describe('multiBaseData', () => {
  it('hydrates initial ID list and collapses overflow tags with maxTagCount', async () => {
    queryEntityApi.mockResolvedValueOnce({
      items: [
        { id: '1', name: '管理员' },
        { id: '2', name: '审计员' },
        { id: '3', name: '访客' },
      ],
      total: 3,
    });

    const value = ref<string[]>(['1', '2', '3']);
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(MultiBaseData, {
          entity: 'role',
          labelField: 'name',
          maxTagCount: 2,
          value: value.value,
          'onUpdate:value': (next) => {
            value.value = next;
          },
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };

    await vi.waitFor(() => {
      const tags = [
        ...container.querySelectorAll('[data-testid="basedata-tag"]'),
      ].map((el) => el.textContent?.trim());
      expect(tags).toEqual(['管理员', '审计员']);
    });

    const overflowTag = container.querySelector(
      '[data-testid="basedata-overflow-tag"]',
    );
    expect(overflowTag?.textContent?.trim()).toBe('+1');
  });

  it('supports continuous multi-keyword cumulative selection, toggle removal, and Backspace', async () => {
    queryEntityApi.mockImplementation(async (_entity, params) => {
      if (params.keyword === '管') {
        return { items: [{ id: '1', name: '管理员' }], total: 1 };
      }
      if (params.keyword === '审') {
        return { items: [{ id: '2', name: '审计员' }], total: 1 };
      }
      return {
        items: [
          { id: '1', name: '管理员' },
          { id: '2', name: '审计员' },
        ],
        total: 2,
      };
    });

    const value = ref<string[]>([]);
    const onChange = vi.fn();
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(MultiBaseData, {
          entity: 'role',
          labelField: 'name',
          searchDebounceMs: 0,
          value: value.value,
          onChange,
          'onUpdate:value': (next) => {
            value.value = next;
          },
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };

    const input = queryInput(container);
    input.dispatchEvent(new FocusEvent('focus'));
    await flush();

    // First search: select 管理员
    input.value = '管';
    input.dispatchEvent(new Event('input'));
    await vi.waitFor(() => {
      expect(queryEntityApi).toHaveBeenLastCalledWith('role', {
        keyword: '管',
        page: 1,
        pageSize: 10,
      });
    });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await flush();
    expect(value.value).toEqual(['1']);
    expect(input.value).toBe('');

    // Second search with different keyword: cumulatively append 审计员
    input.value = '审';
    input.dispatchEvent(new Event('input'));
    await vi.waitFor(() => {
      expect(queryEntityApi).toHaveBeenLastCalledWith('role', {
        keyword: '审',
        page: 1,
        pageSize: 10,
      });
    });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await flush();

    expect(value.value).toEqual(['1', '2']);
    expect(onChange).toHaveBeenLastCalledWith(
      ['1', '2'],
      [
        { id: '1', name: '管理员' },
        { id: '2', name: '审计员' },
      ],
    );

    // Backspace when input is empty removes the last selected tag
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
    await flush();
    expect(value.value).toEqual(['1']);

    // Clear removes remaining selections
    const clearBtn = queryButton(container, 'button[aria-label="Clear"]');
    clearBtn.click();
    await flush();
    expect(value.value).toEqual([]);
  });

  it('enforces maxCount when selecting additional items', async () => {
    queryEntityApi.mockResolvedValue({
      items: [
        { id: '1', name: '管理员' },
        { id: '2', name: '审计员' },
      ],
      total: 2,
    });

    const value = ref<string[]>(['1']);
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(MultiBaseData, {
          entity: 'role',
          labelField: 'name',
          maxCount: 1,
          searchDebounceMs: 0,
          value: value.value,
          'onUpdate:value': (next) => {
            value.value = next;
          },
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };

    const input = queryInput(container);
    input.dispatchEvent(new FocusEvent('focus'));
    await flush();

    // Try selecting second option via keyboard
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await flush();

    expect(value.value).toEqual(['1']);
  });
});
