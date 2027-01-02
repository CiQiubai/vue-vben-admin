import type { QueryField } from '#/api';

import { describe, expect, it } from 'vitest';

import {
  buildQuickFilters,
  mergeFilters,
  normalizeSort,
  resolveDefaultColumns,
  toQueryParams,
} from './query-params';

function field(overrides: Partial<QueryField>): QueryField {
  return {
    filterable: true,
    isKey: false,
    key: 'value',
    label: 'Value',
    operators: ['contains'],
    quickFilter: true,
    sortable: true,
    type: 'text',
    visible: true,
    ...overrides,
  };
}

describe('buildQuickFilters', () => {
  it('maps text to contains and skips empty values', () => {
    const filters = buildQuickFilters(
      [field({ key: 'userName' }), field({ key: 'nickName' })],
      { nickName: '', userName: 'lee' },
    );

    expect(filters).toEqual([
      { field: 'userName', operator: 'contains', value: 'lee' },
    ]);
  });

  it('maps a date range to between with ISO values', () => {
    const filters = buildQuickFilters(
      [field({ key: 'createdAt', type: 'dateTime' })],
      { createdAt: ['2026-01-01T00:00:00', '2026-01-31T23:59:59'] },
    );

    expect(filters[0]).toMatchObject({
      field: 'createdAt',
      operator: 'between',
    });
    expect(filters[0]?.value).toHaveLength(2);
  });

  it('maps multi-select to in', () => {
    const filters = buildQuickFilters(
      [field({ key: 'roleIds', type: 'reference' })],
      { roleIds: [1, 2] },
    );

    expect(filters).toEqual([
      { field: 'roleIds', operator: 'in', value: [1, 2] },
    ]);
  });

  it('maps multi-basedata list with reference metadata to in', () => {
    const filters = buildQuickFilters(
      [
        field({
          key: 'roles',
          reference: { entity: 'role', labelField: 'name', valueField: 'id' },
          type: 'list',
        }),
      ],
      { roles: ['1', '2'] },
    );

    expect(filters).toEqual([
      { field: 'roles', operator: 'in', value: ['1', '2'] },
    ]);
  });
});

describe('normalizeSort', () => {
  it('reads a single vxe sort object', () => {
    expect(normalizeSort({ field: 'id', order: 'desc' })).toEqual([
      { field: 'id', desc: true },
    ]);
  });

  it('ignores non-sort values', () => {
    expect(normalizeSort(null)).toEqual([]);
    expect(normalizeSort({ field: 'id' })).toEqual([]);
  });
});

describe('mergeFilters', () => {
  it('drops value conditions without a value but keeps isNull', () => {
    expect(
      mergeFilters(
        [{ field: 'userName', operator: 'contains', value: '' }],
        [{ field: 'email', operator: 'isNull' }],
      ),
    ).toEqual([{ field: 'email', operator: 'isNull' }]);
  });

  it('drops half-filled ranges and negative text operators', () => {
    expect(
      mergeFilters(
        [{ field: 'createdAt', operator: 'between', value: [undefined, ''] }],
        [{ field: 'userName', operator: 'notStartsWith', value: '' }],
        [{ field: 'email', operator: 'notEndsWith', value: 'a.com' }],
      ),
    ).toEqual([{ field: 'email', operator: 'notEndsWith', value: 'a.com' }]);
  });
});

describe('toQueryParams', () => {
  it('trims keyword and omits empty collections', () => {
    expect(
      toQueryParams({ keyword: '  lee  ', page: 2, pageSize: 10 }),
    ).toEqual({
      keyword: 'lee',
      page: 2,
      pageSize: 10,
    });
  });

  it('maps quick filters into a flat filters list', () => {
    const params = toQueryParams({
      page: 1,
      pageSize: 10,
      quickFilters: [{ field: 'userName', operator: 'contains', value: 'lee' }],
    });

    expect(params.filters).toEqual([
      { field: 'userName', operator: 'contains', value: 'lee' },
    ]);
  });

  it('combines quick filters with entity filters as a flat AND list', () => {
    const params = toQueryParams({
      filters: [
        { field: 'email', operator: 'isNull' },
        { field: 'userName', operator: 'equals', value: 'Lee' },
      ],
      page: 1,
      pageSize: 10,
      quickFilters: [{ field: 'status', operator: 'equals', value: true }],
    });

    expect(params.filters).toEqual([
      { field: 'status', operator: 'equals', value: true },
      { field: 'email', operator: 'isNull' },
      { field: 'userName', operator: 'equals', value: 'Lee' },
    ]);
  });

  it('omits filters when empty', () => {
    const params = toQueryParams({ filters: [], page: 1, pageSize: 10 });
    expect(params.filters).toBeUndefined();
  });

  it('deduplicates and includes columns when provided', () => {
    const params = toQueryParams({
      columns: [' name ', 'id', 'name', '  '],
      page: 1,
      pageSize: 20,
    });
    expect(params.columns).toEqual(['name', 'id']);
  });
});

describe('resolveDefaultColumns', () => {
  it('keeps only visible default columns', () => {
    const columns = resolveDefaultColumns({
      defaultColumns: ['userName', 'missing'],
      fields: [field({ key: 'id', isKey: true }), field({ key: 'userName' })],
    });

    expect(columns).toEqual(['userName']);
  });
});
