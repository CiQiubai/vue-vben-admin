import type { ColumnSetting } from './filter-expression';

import type { QueryField, QuerySchema } from '#/api';

import { describe, expect, it } from 'vitest';

import { resolveGridQueryColumns, syncColumnsFromGrid } from './grid-columns';

function field(overrides: Partial<QueryField>): QueryField {
  return {
    filterable: true,
    isKey: false,
    key: 'name',
    label: 'Name',
    operators: ['equals', 'contains'],
    quickFilter: false,
    sortable: true,
    type: 'text',
    visible: true,
    ...overrides,
  };
}

const schema: Pick<QuerySchema, 'fields' | 'keyField'> = {
  fields: [
    field({ key: 'name', label: '角色名称' }),
    field({ key: 'permissionCount', label: '权限数', type: 'number' }),
    field({ key: 'permissions', label: '权限', type: 'list' }),
    field({ key: 'creatorName', label: '创建人' }),
  ],
  keyField: 'id',
};

describe('resolveGridQueryColumns', () => {
  it('returns visible columns unioned with keyField and requiredColumns without duplicates', () => {
    const settings: ColumnSetting[] = [
      { align: null, fixed: null, key: 'name', visible: true },
      { align: null, fixed: null, key: 'permissionCount', visible: true },
      { align: null, fixed: null, key: 'permissions', visible: false },
      { align: null, fixed: null, key: 'creatorName', visible: false },
    ];

    expect(
      resolveGridQueryColumns(schema, settings, ['name', 'creatorName']),
    ).toEqual(['name', 'permissionCount', 'id', 'creatorName']);
  });

  it('keeps keyField and valid requiredColumns even when all columns are hidden', () => {
    const settings: ColumnSetting[] = [
      { align: null, fixed: null, key: 'name', visible: false },
      { align: null, fixed: null, key: 'permissionCount', visible: false },
    ];

    expect(
      resolveGridQueryColumns(schema, settings, ['name', 'unknownField']),
    ).toEqual(['id', 'name']);
  });
});

describe('syncColumnsFromGrid', () => {
  it('syncs order, visibility, fixed, and align from vxe columns while ignoring non-data columns', () => {
    const current: ColumnSetting[] = [
      { align: null, fixed: null, key: 'name', visible: true },
      { align: null, fixed: null, key: 'permissionCount', visible: true },
      { align: null, fixed: null, key: 'creatorName', visible: false },
    ];

    const synced = syncColumnsFromGrid(current, [
      { align: 'center', field: 'creatorName', fixed: 'left', visible: true },
      { align: '', field: 'name', fixed: '', visible: false },
      { align: 'center', fixed: 'right', visible: true }, // 操作列无 field
    ]);

    expect(synced).toEqual([
      { align: 'center', fixed: 'left', key: 'creatorName', visible: true },
      { align: null, fixed: null, key: 'name', visible: false },
      { align: null, fixed: null, key: 'permissionCount', visible: true },
    ]);
  });
});
