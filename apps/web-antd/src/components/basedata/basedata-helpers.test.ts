import type { QuerySchema } from '#/api';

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
} from './basedata-helpers';

const { getQuerySchemaApi, queryEntityApi } = vi.hoisted(() => ({
  getQuerySchemaApi: vi.fn(),
  queryEntityApi: vi.fn(),
}));

vi.mock('#/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/api')>();
  return {
    ...actual,
    getQuerySchemaApi,
    queryEntityApi,
  };
});

function createSchema(overrides: Partial<QuerySchema> = {}): QuerySchema {
  return {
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
    pageSize: { default: 20, max: 200 },
    title: '权限',
    ...overrides,
  };
}

describe('basedata-helpers', () => {
  beforeEach(() => {
    clearBaseDataSchemaCache();
    getQuerySchemaApi.mockReset();
    queryEntityApi.mockReset();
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
      getQuerySchemaApi
        .mockResolvedValueOnce(zhSchema)
        .mockResolvedValueOnce(enSchema)
        .mockResolvedValueOnce(zhSchema);

      const first = await loadBaseDataSchema('permission');
      const second = await loadBaseDataSchema('permission');
      expect(first).toBe(zhSchema);
      expect(second).toBe(zhSchema);
      expect(getQuerySchemaApi).toHaveBeenCalledTimes(1);

      // Switching locale uses an isolated cache entry.
      i18n.global.locale.value = 'en-US';
      const enResult = await loadBaseDataSchema('permission');
      expect(enResult).toBe(enSchema);
      expect(getQuerySchemaApi).toHaveBeenCalledTimes(2);

      // Clearing cache forces a fresh fetch.
      i18n.global.locale.value = 'zh-CN';
      clearBaseDataSchemaCache('permission');
      await loadBaseDataSchema('permission');
      expect(getQuerySchemaApi).toHaveBeenCalledTimes(3);
    });

    it('evicts rejected promises from cache so subsequent calls can retry', async () => {
      const schema = createSchema();
      getQuerySchemaApi
        .mockRejectedValueOnce(new Error('network error'))
        .mockResolvedValueOnce(schema);

      await expect(loadBaseDataSchema('permission')).rejects.toThrow(
        'network error',
      );
      await expect(loadBaseDataSchema('permission')).resolves.toBe(schema);
      expect(getQuerySchemaApi).toHaveBeenCalledTimes(2);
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
    it('infers labelField and codeField from schema and supports overrides', () => {
      const schema = createSchema();

      expect(
        resolveBaseDataFields(schema, { displayFormat: 'code-name' }),
      ).toEqual({
        codeField: 'expression',
        labelField: 'name',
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

    it('resolves dropdown columns with explicit override or schema fallback', () => {
      const schema = createSchema();
      const ctx = resolveBaseDataFields(schema, { displayFormat: 'code-name' });

      expect(resolveDropdownColumns(schema, ctx)).toEqual([
        { key: 'name', label: '权限名称' },
        { key: 'expression', label: '权限表达式' },
      ]);

      expect(resolveDropdownColumns(schema, ctx, ['expression'])).toEqual([
        { key: 'expression', label: '权限表达式' },
      ]);
    });
  });

  describe('buildDropdownQueryParams', () => {
    it('omits blank keyword and empty filters while keeping active constraints', () => {
      expect(
        buildDropdownQueryParams({
          filters: [{ field: 'status', operator: 'equals', value: true }],
          keyword: '  admin ',
          pageSize: 15,
          sorts: [{ desc: false, field: 'name' }],
        }),
      ).toEqual({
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
    it('only fetches missing ids and chunks requests by 200 items', async () => {
      const totalMissing = MAX_HYDRATE_CHUNK_SIZE + 5;
      const ids = Array.from({ length: totalMissing + 1 }, (_, i) =>
        String(i + 1),
      );
      const cache = new Map<string, Record<string, any>>([
        ['1', { id: '1', name: 'Cached' }],
      ]);

      queryEntityApi.mockImplementation(async (_entity, params) => {
        const chunk = params.filters[0].value as string[];
        return {
          items: chunk.map((id) => ({ id, name: `Item ${id}` })),
          total: chunk.length,
        };
      });

      await hydrateBaseDataRecords('role', ids, cache, 'id');

      expect(queryEntityApi).toHaveBeenCalledTimes(2);
      expect(queryEntityApi.mock.calls[0]?.[1]).toEqual({
        filters: [
          {
            field: 'id',
            operator: 'in',
            value: ids.slice(1, 1 + MAX_HYDRATE_CHUNK_SIZE),
          },
        ],
        page: 1,
        pageSize: MAX_HYDRATE_CHUNK_SIZE,
      });
      expect(queryEntityApi.mock.calls[1]?.[1]).toEqual({
        filters: [
          {
            field: 'id',
            operator: 'in',
            value: ids.slice(1 + MAX_HYDRATE_CHUNK_SIZE),
          },
        ],
        page: 1,
        pageSize: 5,
      });
      expect(cache.get('1')?.name).toBe('Cached');
      expect(cache.get(String(totalMissing + 1))?.name).toBe(
        `Item ${totalMissing + 1}`,
      );
    });
  });
});
