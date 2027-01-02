import { i18n } from '@vben/locales';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearBasedataSchemaCache,
  getBasedataSchemaApi,
  queryBasedataApi,
  queryBasedataOptionsApi,
  resolveBasedataApi,
} from './basedata';
import { saveQueryConfigEntityApi } from './entity-query';

const { get, post, put } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
}));

vi.mock('#/api/request', () => ({
  requestClient: { get, post, put },
}));

describe('basedata api', () => {
  beforeEach(() => {
    clearBasedataSchemaCache();
    get.mockReset();
    post.mockReset();
    put.mockReset();
    i18n.global.locale.value = 'zh-CN';
  });

  afterEach(() => {
    clearBasedataSchemaCache();
    i18n.global.locale.value = '';
  });

  it('caches basedata schema by locale and invalidates when query config is saved', async () => {
    const zhV1 = {
      codeField: 'userName',
      entity: 'user',
      nameField: 'nickName',
    };
    const enV1 = {
      codeField: 'userName',
      entity: 'user',
      nameField: 'nickName',
      title: 'Users',
    };
    const zhV2 = {
      codeField: 'userName',
      entity: 'user',
      nameField: 'nickName',
      title: '账号',
    };
    get
      .mockResolvedValueOnce(zhV1)
      .mockResolvedValueOnce(enV1)
      .mockResolvedValueOnce(zhV2);
    put.mockResolvedValueOnce(undefined);

    expect(await getBasedataSchemaApi('user')).toBe(zhV1);
    expect(await getBasedataSchemaApi('user')).toBe(zhV1);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenLastCalledWith('/basedata/user/schema');

    i18n.global.locale.value = 'en-US';
    expect(await getBasedataSchemaApi('user')).toBe(enV1);
    expect(get).toHaveBeenCalledTimes(2);

    i18n.global.locale.value = 'zh-CN';
    await saveQueryConfigEntityApi('user', { showInQuery: true });
    expect(await getBasedataSchemaApi('user')).toBe(zhV2);
    expect(get).toHaveBeenCalledTimes(3);
  });

  it('calls dedicated options, resolve, and query endpoints', async () => {
    post
      .mockResolvedValueOnce({ items: [{ id: '1', name: 'Admin' }], total: 1 })
      .mockResolvedValueOnce([{ id: '1', name: 'Admin' }])
      .mockResolvedValueOnce({ items: [{ id: '1', name: 'Admin' }], total: 1 });

    await queryBasedataOptionsApi('role', {
      fields: ['id', 'name'],
      keyword: 'Ad',
      page: 1,
      pageSize: 10,
    });
    expect(post).toHaveBeenNthCalledWith(1, '/basedata/role/options', {
      fields: ['id', 'name'],
      keyword: 'Ad',
      page: 1,
      pageSize: 10,
    });

    await resolveBasedataApi('role', {
      fields: ['id', 'name'],
      ids: ['1'],
      valueField: 'id',
    });
    expect(post).toHaveBeenNthCalledWith(2, '/basedata/role/resolve', {
      fields: ['id', 'name'],
      ids: ['1'],
      valueField: 'id',
    });

    await queryBasedataApi('role', {
      columns: ['name', 'id'],
      page: 1,
      pageSize: 20,
    });
    expect(post).toHaveBeenNthCalledWith(3, '/basedata/role/query', {
      columns: ['name', 'id'],
      page: 1,
      pageSize: 20,
    });
  });
});
