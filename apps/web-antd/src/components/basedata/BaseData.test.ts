import type { QuerySchema } from '#/api';

import { createApp, h, nextTick, ref } from 'vue';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearBaseDataSchemaCache } from './basedata-helpers';
import BaseData from './BaseData.vue';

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

const userSchema: QuerySchema = {
  defaultColumns: ['userName', 'nickName'],
  defaultSort: [{ desc: false, field: 'id' }],
  entity: 'user',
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
      key: 'userName',
      label: '用户名',
      operators: ['equals', 'contains'],
      quickFilter: true,
      sortable: true,
      type: 'text',
      visible: true,
    },
    {
      filterable: true,
      isKey: false,
      key: 'nickName',
      label: '昵称',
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
  title: '用户',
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
  getQuerySchemaApi.mockResolvedValue(userSchema);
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

describe('baseData', () => {
  it('hydrates initial ID value and formats label with code-name', async () => {
    queryEntityApi.mockResolvedValueOnce({
      items: [{ id: '7', nickName: '张三', userName: 'zhangsan' }],
      total: 1,
    });

    const value = ref<string | undefined>('7');
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(BaseData, {
          codeField: 'userName',
          displayFormat: 'code-name',
          entity: 'user',
          labelField: 'nickName',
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
    await vi.waitFor(() => {
      expect(input.value).toBe('zhangsan 张三');
    });

    expect(queryEntityApi).toHaveBeenCalledWith('user', {
      filters: [{ field: 'id', operator: 'in', value: ['7'] }],
      page: 1,
      pageSize: 1,
    });
  });

  it('supports fuzzy search, keyboard selection, change payload, and clear', async () => {
    const records = [
      { id: '1', nickName: '管理员', userName: 'admin' },
      { id: '2', nickName: '审核员', userName: 'auditor' },
    ];
    queryEntityApi.mockResolvedValue({
      items: records,
      total: 2,
    });

    const value = ref<string | undefined>(undefined);
    const onChange = vi.fn();
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(BaseData, {
          entity: 'user',
          labelField: 'nickName',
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

    // Input keyword to trigger fuzzy search
    input.value = '审';
    input.dispatchEvent(new Event('input'));
    await vi.waitFor(() => {
      expect(queryEntityApi).toHaveBeenLastCalledWith('user', {
        keyword: '审',
        page: 1,
        pageSize: 10,
      });
    });

    // Move active index down to second record and confirm with Enter
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await flush();

    expect(value.value).toBe('2');
    expect(onChange).toHaveBeenLastCalledWith('2', records[1]);
    expect(input.value).toBe('审核员');

    // Clear resets value to undefined
    const clearBtn = queryButton(container, 'button[aria-label="Clear"]');
    clearBtn.click();
    await flush();

    expect(value.value).toBeUndefined();
    expect(onChange).toHaveBeenLastCalledWith(undefined, undefined);
    expect(input.value).toBe('');
  });

  it('prevents interaction when disabled', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(BaseData, {
          disabled: true,
          entity: 'user',
          labelField: 'nickName',
          searchDebounceMs: 0,
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };

    const input = queryInput(container);
    const f7Btn = queryButton(container, '[data-testid="basedata-f7-trigger"]');
    expect(input.disabled).toBe(true);
    expect(f7Btn.disabled).toBe(true);

    input.dispatchEvent(new FocusEvent('focus'));
    await flush();
    expect(queryEntityApi).not.toHaveBeenCalled();
  });
});
