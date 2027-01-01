import { i18n } from '@vben/locales';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearQuerySchemaCache,
  getQuerySchemaApi,
  resolveEntityLabelsApi,
  saveQueryConfigEntityApi,
} from './entity-query';

const { get, post, put } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
}));

vi.mock('#/api/request', () => ({
  requestClient: { get, post, put },
}));

describe('entity-query api', () => {
  beforeEach(() => {
    clearQuerySchemaCache();
    get.mockReset();
    post.mockReset();
    put.mockReset();
    i18n.global.locale.value = 'zh-CN';
  });

  afterEach(() => {
    clearQuerySchemaCache();
    i18n.global.locale.value = '';
  });

  it('caches query schema by locale and auto-invalidates after saving config', async () => {
    const schemaV1 = { entity: 'user', title: '用户' };
    const schemaV2 = { entity: 'user', title: '账号' };
    get.mockResolvedValueOnce(schemaV1).mockResolvedValueOnce(schemaV2);
    put.mockResolvedValueOnce(undefined);

    expect(await getQuerySchemaApi('user')).toBe(schemaV1);
    expect(await getQuerySchemaApi('user')).toBe(schemaV1);
    expect(get).toHaveBeenCalledTimes(1);

    await saveQueryConfigEntityApi('user', { showInQuery: true });
    expect(await getQuerySchemaApi('user')).toBe(schemaV2);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('resolves entity labels using in-filtered queries and skips request when empty', async () => {
    expect(await resolveEntityLabelsApi('role', [])).toEqual([]);
    expect(post).not.toHaveBeenCalled();

    post.mockResolvedValueOnce({
      items: [
        { id: '2', name: 'Member' },
        { id: '1', name: 'Admin' },
      ],
      total: 2,
    });

    const labels = await resolveEntityLabelsApi('role', ['1', '2', '1']);
    expect(labels).toEqual(['Admin', 'Member']);
    expect(post).toHaveBeenCalledWith('/entity-query/role/query', {
      columns: ['id', 'name'],
      filters: [{ field: 'id', operator: 'in', value: ['1', '2'] }],
      page: 1,
      pageSize: 2,
    });
  });
});
