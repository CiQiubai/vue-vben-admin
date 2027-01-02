import type { QueryField } from '#/api';

import { createApp, h, nextTick } from 'vue';

import { afterEach, describe, expect, it, vi } from 'vitest';

import ConditionValueInput from './ConditionValueInput.vue';

vi.mock('@vben/icons', () => ({
  IconifyIcon: () => h('span'),
}));

vi.mock('#/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/api')>();
  return {
    ...actual,
    getBasedataSchemaApi: vi.fn().mockResolvedValue({
      codeField: 'userName',
      defaultColumns: ['nickName'],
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
      nameField: 'nickName',
      pageSize: { default: 20, max: 200 },
      title: '用户',
    }),
    queryBasedataOptionsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    resolveBasedataApi: vi.fn().mockResolvedValue([]),
  };
});

const referenceField: QueryField = {
  filterable: true,
  isKey: false,
  key: 'creatorId',
  label: '创建人',
  operators: ['equals', 'notEquals', 'in', 'notIn'],
  quickFilter: false,
  reference: {
    entity: 'user',
    labelField: 'nickName',
    valueField: 'id',
  },
  sortable: true,
  type: 'reference',
  visible: true,
};

let cleanup: (() => void) | undefined;

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

describe('conditionValueInput reference fields', () => {
  it('renders BaseData for single-value reference operators', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(ConditionValueInput, {
          field: referenceField,
          operator: 'equals',
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };
    await nextTick();

    expect(container.querySelector('.basedata-control')).not.toBeNull();
    expect(container.querySelector('.multi-basedata-control')).toBeNull();
  });

  it('renders MultiBaseData for in/notIn reference operators', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp({
      render: () =>
        h(ConditionValueInput, {
          field: referenceField,
          operator: 'in',
        }),
    });
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };
    await nextTick();

    expect(container.querySelector('.multi-basedata-control')).not.toBeNull();
    expect(container.querySelector('.basedata-control')).toBeNull();
  });
});
