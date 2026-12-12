import type { QueryField, QueryFilterGroup } from '#/api';

import { describe, expect, it } from 'vitest';

import {
  buildQuickFilters,
  combineFilterGroups,
  mergeFilters,
  normalizeFilterGroup,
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

describe('normalizeFilterGroup', () => {
  it('drops value-less conditions and empty groups', () => {
    const normalized = normalizeFilterGroup({
      filters: [
        { field: 'email', operator: 'contains', value: '' },
        { field: 'id', operator: 'isNull' },
      ],
      groups: [{ filters: [], logic: 'and' }],
      logic: 'or',
    });

    expect(normalized).toEqual({
      filters: [{ field: 'id', operator: 'isNull' }],
      groups: [],
      logic: 'or',
    });
  });

  it('returns undefined when the group is empty', () => {
    expect(normalizeFilterGroup({ filters: [], logic: 'and' })).toBeUndefined();
    expect(normalizeFilterGroup(undefined)).toBeUndefined();
  });

  it('keeps nested groups', () => {
    const normalized = normalizeFilterGroup({
      filters: [],
      groups: [
        {
          filters: [{ field: 'userName', operator: 'equals', value: 'Lee' }],
          logic: 'or',
        },
      ],
      logic: 'and',
    });

    expect(normalized?.groups).toHaveLength(1);
    expect(normalized?.groups?.[0]?.logic).toBe('or');
  });
});

describe('combineFilterGroups', () => {
  it('returns undefined when every group is empty', () => {
    expect(
      combineFilterGroups('and', [undefined, { filters: [], logic: 'and' }]),
    ).toBeUndefined();
  });

  it('returns a single group directly', () => {
    const group: QueryFilterGroup = {
      filters: [{ field: 'id', operator: 'isNull' }],
      logic: 'or',
    };

    expect(combineFilterGroups('and', [group])).toEqual({
      filters: [{ field: 'id', operator: 'isNull' }],
      groups: [],
      logic: 'or',
    });
  });

  it('wraps multiple groups with the requested logic', () => {
    expect(
      combineFilterGroups('and', [
        { filters: [{ field: 'id', operator: 'isNull' }], logic: 'and' },
        { filters: [{ field: 'email', operator: 'isNotNull' }], logic: 'or' },
      ]),
    ).toEqual({
      groups: [
        {
          filters: [{ field: 'id', operator: 'isNull' }],
          groups: [],
          logic: 'and',
        },
        {
          filters: [{ field: 'email', operator: 'isNotNull' }],
          groups: [],
          logic: 'or',
        },
      ],
      logic: 'and',
    });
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

  it('maps quick filters into an AND group', () => {
    const params = toQueryParams({
      page: 1,
      pageSize: 10,
      quickFilters: [{ field: 'userName', operator: 'contains', value: 'lee' }],
    });

    expect(params.filter).toEqual({
      filters: [{ field: 'userName', operator: 'contains', value: 'lee' }],
      groups: [],
      logic: 'and',
    });
  });

  it('combines quick filters with the advanced tree using AND', () => {
    const advanced: QueryFilterGroup = {
      filters: [
        { field: 'email', operator: 'isNull' },
        { field: 'userName', operator: 'equals', value: 'Lee' },
      ],
      logic: 'or',
    };

    const params = toQueryParams({
      advancedFilter: advanced,
      page: 1,
      pageSize: 10,
      quickFilters: [{ field: 'status', operator: 'equals', value: true }],
    });

    expect(params.filter).toEqual({
      groups: [
        {
          filters: [{ field: 'status', operator: 'equals', value: true }],
          groups: [],
          logic: 'and',
        },
        {
          filters: [
            { field: 'email', operator: 'isNull' },
            { field: 'userName', operator: 'equals', value: 'Lee' },
          ],
          groups: [],
          logic: 'or',
        },
      ],
      logic: 'and',
    });
  });

  it('keeps an advanced-only filter tree', () => {
    const params = toQueryParams({
      advancedFilter: {
        filters: [{ field: 'email', operator: 'isNull' }],
        logic: 'or',
      },
      page: 1,
      pageSize: 10,
    });

    expect(params.filter).toEqual({
      filters: [{ field: 'email', operator: 'isNull' }],
      groups: [],
      logic: 'or',
    });
  });
});

describe('resolveDefaultColumns', () => {
  it('keeps visible default columns and prepends the key', () => {
    const columns = resolveDefaultColumns({
      defaultColumns: ['userName', 'missing'],
      fields: [field({ key: 'id', isKey: true }), field({ key: 'userName' })],
      keyField: 'id',
    });

    expect(columns).toEqual(['id', 'userName']);
  });
});
