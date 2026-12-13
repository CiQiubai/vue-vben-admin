import type { QueryField, QuerySchema } from '#/api';

import { describe, expect, it } from 'vitest';

import {
  batchDraftToFilterGroup,
  buildAdvancedFilter,
  conditionRowsToFilterGroup,
  countFilterConditions,
  createBatchDraft,
  createColumnSettings,
  createConditionRow,
  createSortSettings,
} from './filter-expression';

function field(overrides: Partial<QueryField>): QueryField {
  return {
    filterable: true,
    isKey: false,
    key: 'value',
    label: 'Value',
    operators: ['equals', 'contains', 'in', 'isNull'],
    quickFilter: false,
    sortable: true,
    type: 'text',
    visible: true,
    ...overrides,
  };
}

const fields = [
  field({ key: 'code' }),
  field({ key: 'name' }),
  field({ key: 'status', type: 'enum' }),
];

function row(overrides: Parameters<typeof createConditionRow>[0]) {
  return createConditionRow(overrides);
}

describe('conditionRowsToFilterGroup', () => {
  it('merges same-logic rows into one AND group', () => {
    const filter = conditionRowsToFilterGroup([
      row({ field: 'code', logic: 'and', operator: 'equals', value: 'a' }),
      row({ field: 'name', logic: 'and', operator: 'equals', value: 'b' }),
    ]);

    expect(filter).toEqual({
      filters: [
        { field: 'code', operator: 'equals', value: 'a' },
        { field: 'name', operator: 'equals', value: 'b' },
      ],
      groups: [],
      logic: 'and',
    });
  });

  it('binds AND tighter than OR without parentheses', () => {
    const filter = conditionRowsToFilterGroup([
      row({ field: 'code', logic: 'and', operator: 'equals', value: 'a' }),
      row({ field: 'name', logic: 'or', operator: 'equals', value: 'b' }),
      row({ field: 'status', logic: 'and', operator: 'equals', value: 'c' }),
    ]);

    expect(filter).toEqual({
      filters: [{ field: 'status', operator: 'equals', value: 'c' }],
      groups: [
        {
          filters: [
            { field: 'code', operator: 'equals', value: 'a' },
            { field: 'name', operator: 'equals', value: 'b' },
          ],
          groups: [],
          logic: 'and',
        },
      ],
      logic: 'or',
    });
  });

  it('honours explicit parentheses', () => {
    const filter = conditionRowsToFilterGroup([
      row({
        field: 'code',
        leftParen: 1,
        logic: 'or',
        operator: 'equals',
        value: 'a',
      }),
      row({
        field: 'name',
        logic: 'and',
        operator: 'equals',
        value: 'b',
        rightParen: 1,
      }),
      row({ field: 'status', logic: 'and', operator: 'equals', value: 'c' }),
    ]);

    expect(filter).toEqual({
      filters: [{ field: 'status', operator: 'equals', value: 'c' }],
      groups: [
        {
          filters: [
            { field: 'code', operator: 'equals', value: 'a' },
            { field: 'name', operator: 'equals', value: 'b' },
          ],
          groups: [],
          logic: 'or',
        },
      ],
      logic: 'and',
    });
  });

  it('supports multiple parentheses in one row', () => {
    const filter = conditionRowsToFilterGroup([
      row({
        field: 'code',
        leftParen: 2,
        logic: 'or',
        operator: 'equals',
        value: 'a',
      }),
      row({
        field: 'name',
        logic: 'and',
        operator: 'equals',
        rightParen: 1,
        value: 'b',
      }),
      row({
        field: 'status',
        logic: 'and',
        operator: 'equals',
        rightParen: 1,
        value: 'c',
      }),
    ]);

    expect(filter).toEqual({
      filters: [{ field: 'status', operator: 'equals', value: 'c' }],
      groups: [
        {
          filters: [
            { field: 'code', operator: 'equals', value: 'a' },
            { field: 'name', operator: 'equals', value: 'b' },
          ],
          groups: [],
          logic: 'or',
        },
      ],
      logic: 'and',
    });
  });

  it('skips incomplete rows', () => {
    const filter = conditionRowsToFilterGroup([
      row({ field: 'code', logic: 'and', operator: 'equals', value: '' }),
      row({ field: 'name', logic: 'and', operator: 'equals', value: 'b' }),
    ]);

    expect(filter).toEqual({
      filters: [{ field: 'name', operator: 'equals', value: 'b' }],
      groups: [],
      logic: 'and',
    });
  });

  it('ignores stray closing parentheses instead of dropping conditions', () => {
    const filter = conditionRowsToFilterGroup([
      row({
        field: 'code',
        logic: 'and',
        operator: 'equals',
        rightParen: 1,
        value: 'a',
      }),
      row({ field: 'name', logic: 'and', operator: 'equals', value: 'b' }),
    ]);

    expect(filter).toEqual({
      filters: [
        { field: 'code', operator: 'equals', value: 'a' },
        { field: 'name', operator: 'equals', value: 'b' },
      ],
      groups: [],
      logic: 'and',
    });
  });

  it('auto-closes missing parentheses', () => {
    const filter = conditionRowsToFilterGroup([
      row({
        field: 'code',
        leftParen: 1,
        logic: 'and',
        operator: 'equals',
        value: 'a',
      }),
      row({ field: 'name', logic: 'and', operator: 'equals', value: 'b' }),
    ]);

    expect(filter).toEqual({
      filters: [
        { field: 'code', operator: 'equals', value: 'a' },
        { field: 'name', operator: 'equals', value: 'b' },
      ],
      groups: [],
      logic: 'and',
    });
  });

  it('keeps value-less operators', () => {
    expect(
      conditionRowsToFilterGroup([
        row({ field: 'code', logic: 'and', operator: 'isNull' }),
      ]),
    ).toEqual({
      filters: [{ field: 'code', operator: 'isNull' }],
      groups: [],
      logic: 'and',
    });
  });
});

describe('batchDraftToFilterGroup', () => {
  it('treats each row as a combination joined by OR in column mode', () => {
    const filter = batchDraftToFilterGroup(
      {
        connectors: ['and'],
        fields: ['code', 'name'],
        mode: 'column',
        rows: [
          ['a', 'b'],
          ['c', 'd'],
        ],
      },
      fields,
    );

    expect(filter).toEqual({
      filters: [],
      groups: [
        {
          filters: [
            { field: 'code', operator: 'equals', value: 'a' },
            { field: 'name', operator: 'equals', value: 'b' },
          ],
          groups: [],
          logic: 'and',
        },
        {
          filters: [
            { field: 'code', operator: 'equals', value: 'c' },
            { field: 'name', operator: 'equals', value: 'd' },
          ],
          groups: [],
          logic: 'and',
        },
      ],
      logic: 'or',
    });
  });

  it('transposes column mode in row mode', () => {
    const filter = batchDraftToFilterGroup(
      {
        connectors: ['and'],
        fields: ['code', 'name'],
        mode: 'row',
        rows: [
          ['a', 'b'],
          ['c', 'd'],
        ],
      },
      fields,
    );

    expect(filter).toEqual({
      filters: [],
      groups: [
        {
          filters: [
            { field: 'code', operator: 'equals', value: 'a' },
            { field: 'code', operator: 'equals', value: 'c' },
          ],
          groups: [],
          logic: 'or',
        },
        {
          filters: [
            { field: 'name', operator: 'equals', value: 'b' },
            { field: 'name', operator: 'equals', value: 'd' },
          ],
          groups: [],
          logic: 'or',
        },
      ],
      logic: 'and',
    });
  });

  it('applies connectors with AND precedence inside a row', () => {
    const filter = batchDraftToFilterGroup(
      {
        connectors: ['or', 'and'],
        fields: ['code', 'name', 'status'],
        mode: 'column',
        rows: [['a', 'b', 'c']],
      },
      fields,
    );

    expect(filter).toEqual({
      filters: [],
      groups: [
        {
          filters: [{ field: 'code', operator: 'equals', value: 'a' }],
          groups: [
            {
              filters: [
                { field: 'name', operator: 'equals', value: 'b' },
                { field: 'status', operator: 'equals', value: 'c' },
              ],
              groups: [],
              logic: 'and',
            },
          ],
          logic: 'or',
        },
      ],
      logic: 'or',
    });
  });

  it('returns undefined for an empty draft', () => {
    expect(
      batchDraftToFilterGroup(
        { connectors: [], fields: ['code'], mode: 'column', rows: [] },
        fields,
      ),
    ).toBeUndefined();
    expect(
      batchDraftToFilterGroup(createBatchDraft([]), fields),
    ).toBeUndefined();
  });

  it('skips blank cells', () => {
    const filter = batchDraftToFilterGroup(
      {
        connectors: ['and'],
        fields: ['code', 'name'],
        mode: 'column',
        rows: [['a', '']],
      },
      fields,
    );

    expect(filter).toEqual({
      filters: [],
      groups: [
        {
          filters: [{ field: 'code', operator: 'equals', value: 'a' }],
          groups: [],
          logic: 'and',
        },
      ],
      logic: 'or',
    });
  });
});

describe('buildAdvancedFilter', () => {
  it('combines common and batch conditions with AND', () => {
    const filter = buildAdvancedFilter(
      [row({ field: 'code', logic: 'and', operator: 'equals', value: 'a' })],
      {
        connectors: ['and'],
        fields: ['code', 'name'],
        mode: 'column',
        rows: [['a', 'b']],
      },
      fields,
    );

    expect(filter?.logic).toBe('and');
    expect(filter?.groups).toHaveLength(2);
    expect(countFilterConditions(filter)).toBe(3);
  });

  it('returns undefined when nothing is configured', () => {
    expect(
      buildAdvancedFilter([], createBatchDraft([]), fields),
    ).toBeUndefined();
  });
});

describe('createColumnSettings', () => {
  it('marks default columns visible and keeps schema order', () => {
    const schema: QuerySchema = {
      defaultColumns: ['name', 'id'],
      defaultSort: [],
      entity: 'user',
      fields: [
        field({ key: 'id', isKey: true }),
        field({ key: 'name' }),
        field({ key: 'status' }),
      ],
      keyField: 'id',
      keyword: { enabled: false },
      pageSize: { default: 20, max: 100 },
    };

    expect(createColumnSettings(schema)).toEqual([
      { align: null, fixed: null, key: 'name', visible: true },
      { align: null, fixed: null, key: 'id', visible: true },
      { align: null, fixed: null, key: 'status', visible: false },
    ]);
  });

  it('leaves the key field hidden when it is not a default column', () => {
    const schema: QuerySchema = {
      defaultColumns: ['name'],
      defaultSort: [],
      entity: 'user',
      fields: [
        field({ key: 'id', isKey: true }),
        field({ key: 'name' }),
        field({ key: 'status' }),
      ],
      keyField: 'id',
      keyword: { enabled: false },
      pageSize: { default: 20, max: 100 },
    };

    expect(createColumnSettings(schema)).toEqual([
      { align: null, fixed: null, key: 'name', visible: true },
      { align: null, fixed: null, key: 'id', visible: false },
      { align: null, fixed: null, key: 'status', visible: false },
    ]);
  });

  it('maps default sorts', () => {
    const schema: QuerySchema = {
      defaultColumns: [],
      defaultSort: [
        { desc: true, field: 'name' },
        { desc: false, field: 'status' },
      ],
      entity: 'user',
      fields: [field({ key: 'name' }), field({ key: 'status' })],
      keyField: 'id',
      keyword: { enabled: false },
      pageSize: { default: 20, max: 100 },
    };

    expect(createSortSettings(schema)).toEqual([
      { desc: true, field: 'name' },
      { desc: false, field: 'status' },
    ]);
  });

  it('drops the key field from default sorts', () => {
    const schema: QuerySchema = {
      defaultColumns: [],
      defaultSort: [
        { desc: false, field: 'id' },
        { desc: true, field: 'name' },
      ],
      entity: 'user',
      fields: [field({ isKey: true, key: 'id' }), field({ key: 'name' })],
      keyField: 'id',
      keyword: { enabled: false },
      pageSize: { default: 20, max: 100 },
    };

    expect(createSortSettings(schema)).toEqual([{ desc: true, field: 'name' }]);
  });
});
