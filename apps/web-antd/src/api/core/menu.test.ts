import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMenuListApi } from './menu';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('#/api/request', () => ({ requestClient: { get } }));

describe('getMenuListApi', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('loads the whole menu tree with a single request', async () => {
    const tree = [{ id: '1', title: '菜单管理' }];
    get.mockResolvedValue(tree);

    await expect(getMenuListApi()).resolves.toBe(tree);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/menu/list');
  });
});
