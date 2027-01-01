import type { QueryField, QuerySchema } from '#/api';

import { describe, expect, it } from 'vitest';

import {
  batchDraftToFilters,
  buildEntityFilters,
  conditionRowsToFilters,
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
  field({ key: 'status', type: 'boolean' }),
];

function row(overrides: Parameters<typeof createConditionRow>[0]) {
  return createConditionRow(overrides);
}

describe('conditionRowsToFilters', () => {
  it('returns a flat list of conditions', () => {
    const filters = conditionRowsToFilters([
      row({ field: 'code', operator: 'equals', value: 'a' }),
      row({ field: 'name', operator: 'equals', value: 'b' }),
    ]);

    expect(filters).toEqual([
      { field: 'code', operator: 'equals', value: 'a' },
      { field: 'name', operator: 'equals', value: 'b' },
    ]);
  });

  it('skips incomplete rows', () => {
    expect(
      conditionRowsToFilters([
        row({ field: 'code', operator: 'equals', value: '' }),
        row({ field: 'name', operator: 'equals', value: 'b' }),
      ]),
    ).toEqual([{ field: 'name', operator: 'equals', value: 'b' }]);
  });

  it('keeps value-less operators', () => {
    expect(
      conditionRowsToFilters([row({ field: 'code', operator: 'isNull' })]),
    ).toEqual([{ field: 'code', operator: 'isNull' }]);
  });
});

describe('batchDraftToFilters', () => {
  it('flattens every non-empty cell into an AND condition', () => {
    const filters = batchDraftToFilters(
      {
        fields: ['code', 'name'],
        rows: [
          ['a', 'b'],
          ['c', ''],
        ],
      },
      fields,
    );

    expect(filters).toEqual([
      { field: 'code', operator: 'equals', value: 'a' },
      { field: 'name', operator: 'equals', value: 'b' },
      { field: 'code', operator: 'equals', value: 'c' },
    ]);
  });

  it('returns empty for an empty draft', () => {
    expect(batchDraftToFilters(createBatchDraft([]), fields)).toEqual([]);
  });
});

describe('buildEntityFilters', () => {
  it('combines common and batch conditions into one flat list', () => {
    const filters = buildEntityFilters(
      [row({ field: 'code', operator: 'equals', value: 'a' })],
      {
        fields: ['code', 'name'],
        rows: [['a', 'b']],
      },
      fields,
    );

    expect(countFilterConditions(filters)).toBe(3);
    expect(filters).toEqual([
      { field: 'code', operator: 'equals', value: 'a' },
      { field: 'code', operator: 'equals', value: 'a' },
      { field: 'name', operator: 'equals', value: 'b' },
    ]);
  });

  it('returns an empty list when nothing is configured', () => {
    expect(buildEntityFilters([], createBatchDraft([]), fields)).toEqual([]);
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

  it('maps default sorts and drops the key field', () => {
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
