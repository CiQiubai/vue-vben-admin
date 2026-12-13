import type { QueryField, QuerySchema } from '#/api';

import { beforeEach, describe, expect, it } from 'vitest';

import { createDefaultFilterState } from './filter-expression';
import {
  filterStateStorageKey,
  loadFilterState,
  restoreFilterState,
  saveFilterState,
} from './filter-state-storage';

function field(key: string, overrides: Partial<QueryField> = {}): QueryField {
  return {
    filterable: true,
    isKey: false,
    key,
    label: key,
    operators: ['equals'],
    quickFilter: false,
    sortable: true,
    type: 'text',
    visible: true,
    ...overrides,
  };
}

const schema: QuerySchema = {
  defaultColumns: ['name'],
  defaultSort: [],
  entity: 'user',
  fields: [field('id', { isKey: true }), field('name'), field('email')],
  keyField: 'id',
  keyword: { enabled: true },
  pageSize: { default: 20, max: 200 },
  title: 'Users',
};

describe('filterStateStorage', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('round-trips the applied state per entity', () => {
    const state = {
      ...createDefaultFilterState(schema),
      rows: [
        {
          field: 'name',
          id: 'row-1',
          leftParen: 0,
          logic: 'and' as const,
          operator: 'equals' as const,
          rightParen: 0,
          value: 'lee',
        },
      ],
    };

    saveFilterState('user', state);

    expect(loadFilterState('user', schema)).toEqual(state);
    expect(loadFilterState('role', schema)).toEqual(
      createDefaultFilterState(schema),
    );
  });

  it('falls back to defaults when stored JSON is corrupt', () => {
    sessionStorage.setItem(filterStateStorageKey('user'), '{not-json');

    expect(loadFilterState('user', schema)).toEqual(
      createDefaultFilterState(schema),
    );
  });

  it('drops settings for fields missing from the current schema', () => {
    const restored = restoreFilterState(schema, {
      batch: {
        connectors: ['and'],
        fields: ['name', 'removed'],
        mode: 'column',
        rows: [['lee', 'x']],
      },
      columns: [
        { align: null, fixed: null, key: 'removed', visible: true },
        { align: 'left', fixed: 'left', key: 'name', visible: true },
      ],
      rows: [
        { field: 'removed', operator: 'equals', value: 'x' },
        { field: 'email', operator: 'equals', value: 'y' },
      ],
      sorts: [
        { desc: true, field: 'removed' },
        { desc: true, field: 'email' },
      ],
    });

    expect(restored.columns.map((column) => column.key)).toEqual([
      'name',
      'id',
      'email',
    ]);
    expect(restored.columns[0]).toMatchObject({
      align: 'left',
      fixed: 'left',
      visible: true,
    });
    expect(restored.rows.map((row) => row.field)).toEqual(['email']);
    expect(restored.sorts).toEqual([{ desc: true, field: 'email' }]);
    expect(restored.batch.fields).toEqual(['name']);
    expect(restored.batch.rows).toEqual([['lee']]);
  });

  it('keeps newly added schema fields with default visibility', () => {
    const restored = restoreFilterState(schema, {
      columns: [{ align: null, fixed: null, key: 'name', visible: false }],
    });

    expect(restored.columns).toEqual([
      { align: null, fixed: null, key: 'name', visible: false },
      { align: null, fixed: null, key: 'id', visible: false },
      { align: null, fixed: null, key: 'email', visible: false },
    ]);
  });
});
