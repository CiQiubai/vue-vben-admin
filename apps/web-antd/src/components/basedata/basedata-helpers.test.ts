import type { BasedataSchema } from '#/api';

import { i18n } from '@vben/locales';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildDropdownQueryParams,
  clearBaseDataSchemaCache,
  formatBaseDataLabel,
  hydrateBaseDataRecords,
  loadBaseDataSchema,
  MAX_HYDRATE_CHUNK_SIZE,
  normalizeIdList,
  normalizeSingleId,
  resolveBaseDataFields,
  resolveDropdownColumns,
  resolveDropdownQueryFields,
  resolveHydrateFields,
  resolveModalQueryColumns,
} from './basedata-helpers';

const { get, post } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock('#/api/request', () => ({
  requestClient: { get, post },
}));

function createSchema(overrides: Partial<BasedataSchema> = {}): BasedataSchema {
  return {
    codeField: 'expression',
    defaultColumns: ['expression', 'name'],
    defaultSort: [{ desc: false, field: 'id' }],
    entity: 'permission',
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
        key: 'expression',
        label: '权限表达式',
        operators: ['equals', 'contains'],
        quickFilter: false,
        sortable: true,
        type: 'text',
        visible: true,
      },
      {
        filterable: true,
        isKey: false,
        key: 'name',
        label: '权限名称',
        operators: ['equals', 'contains'],
        quickFilter: false,
        sortable: true,
        type: 'text',
        visible: true,
      },
    ],
    keyField: 'id',
    keyword: { enabled: true },
    nameField: 'name',
    pageSize: { default: 20, max: 200 },
    title: '权限',
    ...overrides,
  };
}

describe('basedata-helpers', () => {
  beforeEach(() => {
    clearBaseDataSchemaCache();
    get.mockReset();
    post.mockReset();
    i18n.global.locale.value = 'zh-CN';
  });

  afterEach(() => {
    clearBaseDataSchemaCache();
    i18n.global.locale.value = '';
  });

  describe('loadBaseDataSchema', () => {
    it('caches schema per entity and locale and supports manual invalidation', async () => {
      const zhSchema = createSchema({ title: '权限' });
      const enSchema = createSchema({ title: 'Permissions' });
      get
        .mockResolvedValueOnce(zhSchema)
        .mockResolvedValueOnce(enSchema)
        .mockResolvedValueOnce(zhSchema);

      const first = await loadBaseDataSchema('permission');
      const second = await loadBaseDataSchema('permission');
      expect(first).toBe(zhSchema);
      expect(second).toBe(zhSchema);
      expect(get).toHaveBeenCalledTimes(1);
      expect(get).toHaveBeenCalledWith('/basedata/permission/schema');

      // Switching locale uses an isolated cache entry.
      i18n.global.locale.value = 'en-US';
      const enResult = await loadBaseDataSchema('permission');
      expect(enResult).toBe(enSchema);
      expect(get).toHaveBeenCalledTimes(2);

      // Clearing cache forces a fresh fetch.
      i18n.global.locale.value = 'zh-CN';
      clearBaseDataSchemaCache('permission');
      await loadBaseDataSchema('permission');
      expect(get).toHaveBeenCalledTimes(3);
    });

    it('evicts rejected promises from cache so subsequent calls can retry', async () => {
      const schema = createSchema();
      get
        .mockRejectedValueOnce(new Error('network error'))
        .mockResolvedValueOnce(schema);

      await expect(loadBaseDataSchema('permission')).rejects.toThrow(
        'network error',
      );
      await expect(loadBaseDataSchema('permission')).resolves.toBe(schema);
      expect(get).toHaveBeenCalledTimes(2);
    });
  });

  describe('normalizeSingleId & normalizeIdList', () => {
    it('normalizes valid values and drops blank/invalid entries', () => {
      expect(normalizeSingleId(' 42 ')).toBe('42');
      expect(normalizeSingleId(100)).toBe('100');
      expect(normalizeSingleId('')).toBeUndefined();
      expect(normalizeSingleId('   ')).toBeUndefined();
      expect(normalizeSingleId(null)).toBeUndefined();
      expect(normalizeSingleId(Number.NaN)).toBeUndefined();

      expect(normalizeIdList(['1', 2, '1', '', null, ' 3 '])).toEqual([
        '1',
        '2',
        '3',
      ]);
      expect(normalizeIdList('not-an-array')).toEqual([]);
    });
  });

  describe('resolveBaseDataFields & formatBaseDataLabel', () => {
    it('prefers schema nameField and codeField metadata and supports overrides', () => {
      const schema = createSchema({
        codeField: 'customCode',
        fields: [
          {
            filterable: true,
            isKey: false,
            key: 'customCode',
            label: '编码',
            operators: ['equals'],
            quickFilter: false,
            sortable: true,
            type: 'text',
            visible: true,
          },
          {
            filterable: true,
            isKey: false,
            key: 'customTitle',
            label: '标题',
            operators: ['equals'],
            quickFilter: false,
            sortable: true,
            type: 'text',
            visible: true,
          },
        ],
        nameField: 'customTitle',
      });

      expect(
        resolveBaseDataFields(schema, { displayFormat: 'code-name' }),
      ).toEqual({
        codeField: 'customCode',
        labelField: 'customTitle',
        valueField: 'id',
      });

      expect(
        resolveBaseDataFields(schema, {
          codeField: 'expression',
          labelField: 'name',
          valueField: 'id',
        }),
      ).toEqual({
        codeField: 'expression',
        labelField: 'name',
        valueField: 'id',
      });
    });

    it('formats name, code-name, deduplicated code-name, and custom formatter', () => {
      const ctx = {
        codeField: 'expression',
        labelField: 'name',
        valueField: 'id',
      };

      expect(
        formatBaseDataLabel(
          { expression: 'sys:user:add', id: '1', name: '新增用户' },
          ctx,
          'name',
        ),
      ).toBe('新增用户');

      expect(
        formatBaseDataLabel(
          { expression: 'sys:user:add', id: '1', name: '新增用户' },
          ctx,
          'code-name',
        ),
      ).toBe('sys:user:add 新增用户');

      expect(
        formatBaseDataLabel(
          { expression: 'Admin', id: '2', name: 'Admin' },
          ctx,
          'code-name',
        ),
      ).toBe('Admin');

      expect(
        formatBaseDataLabel(
          { expression: 'sys:user:add', id: '1', name: '新增用户' },
          ctx,
          (row) => `${row.name} (${row.expression})`,
        ),
      ).toBe('新增用户 (sys:user:add)');

      expect(formatBaseDataLabel({ id: '99' }, ctx, 'code-name')).toBe('99');
    });

    it('resolves dropdown columns without pulling computed or list fields', () => {
      const permSchema = createSchema();
      const permCtx = resolveBaseDataFields(permSchema, {
        displayFormat: 'code-name',
      });

      expect(resolveDropdownColumns(permSchema, permCtx)).toEqual([
        { key: 'name', label: '权限名称' },
        { key: 'expression', label: '权限表达式' },
      ]);

      expect(
        resolveDropdownColumns(permSchema, permCtx, ['expression']),
      ).toEqual([{ key: 'expression', label: '权限表达式' }]);

      // Role has codeField === nameField === 'name', plus computed permissionCount in defaultColumns.
      const roleSchema = createSchema({
        codeField: 'name',
        defaultColumns: ['name', 'permissionCount'],
        entity: 'role',
        fields: [
          {
            filterable: true,
            isKey: false,
            key: 'name',
            label: '角色名称',
            operators: ['equals', 'contains'],
            quickFilter: false,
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
        nameField: 'name',
      });
      const roleCtx = resolveBaseDataFields(roleSchema);
      expect(resolveDropdownColumns(roleSchema, roleCtx)).toEqual([
        { key: 'name', label: '角色名称' },
      ]);
    });

    it('computes minimal query fields for dropdown, hydrate, and F7 modal', () => {
      const schema = createSchema({
        fields: [
          ...createSchema().fields,
          {
            filterable: true,
            isKey: false,
            key: 'roles',
            label: '角色',
            operators: ['in'],
            quickFilter: false,
            sortable: false,
            type: 'list',
            visible: true,
          },
        ],
      });
      const ctx = resolveBaseDataFields(schema, { displayFormat: 'code-name' });
      const cols = resolveDropdownColumns(schema, ctx);

      expect(resolveDropdownQueryFields(schema, ctx, cols)).toEqual([
        'id',
        'name',
        'expression',
      ]);
      expect(resolveHydrateFields(schema, ctx)).toEqual([
        'id',
        'name',
        'expression',
      ]);
      expect(resolveModalQueryColumns(schema, ctx, ['roles', 'name'])).toEqual([
        'roles',
        'name',
        'id',
        'expression',
      ]);
    });
  });

  describe('buildDropdownQueryParams', () => {
    it('omits blank keyword and empty filters while keeping fields and constraints', () => {
      expect(
        buildDropdownQueryParams({
          fields: ['id', 'name', 'name'],
          filters: [{ field: 'status', operator: 'equals', value: true }],
          keyword: '  admin ',
          pageSize: 15,
          sorts: [{ desc: false, field: 'name' }],
        }),
      ).toEqual({
        fields: ['id', 'name'],
        filters: [{ field: 'status', operator: 'equals', value: true }],
        keyword: 'admin',
        page: 1,
        pageSize: 15,
        sorts: [{ desc: false, field: 'name' }],
      });

      expect(buildDropdownQueryParams({ keyword: '   ' })).toEqual({
        page: 1,
        pageSize: 10,
      });
    });
  });

  describe('hydrateBaseDataRecords', () => {
    it('only fetches missing ids via /basedata/{entity}/resolve in chunks of 200', async () => {
      const totalMissing = MAX_HYDRATE_CHUNK_SIZE + 5;
      const ids = Array.from({ length: totalMissing + 1 }, (_, i) =>
        String(i + 1),
      );
      const cache = new Map<string, Record<string, any>>([
        ['1', { id: '1', name: 'Cached' }],
      ]);

      post.mockImplementation(async (_url, params) => {
        const chunk = params.ids as string[];
        return chunk.map((id) => ({ id, name: `Item ${id}` }));
      });

      await hydrateBaseDataRecords('role', ids, cache, 'id', ['id', 'name']);

      expect(post).toHaveBeenCalledTimes(2);
      expect(post).toHaveBeenNthCalledWith(1, '/basedata/role/resolve', {
        fields: ['id', 'name'],
        ids: ids.slice(1, 1 + MAX_HYDRATE_CHUNK_SIZE),
        valueField: 'id',
      });
      expect(post).toHaveBeenNthCalledWith(2, '/basedata/role/resolve', {
        fields: ['id', 'name'],
        ids: ids.slice(1 + MAX_HYDRATE_CHUNK_SIZE),
        valueField: 'id',
      });
      expect(cache.get('1')?.name).toBe('Cached');
      expect(cache.get(String(totalMissing + 1))?.name).toBe(
        `Item ${totalMissing + 1}`,
      );
    });
  });
});
