import { describe, expect, it } from 'vitest';

import { toIdArray, toMenuPayload } from './menu-schema';

const baseValues = {
  name: 'SystemUser',
  path: '/system/user',
  title: 'page.system.user.title',
};

describe('toMenuPayload', () => {
  it('drops the component for a catalog', () => {
    const payload = toMenuPayload({
      ...baseValues,
      component: '/system/user/list',
      type: 'catalog',
    });

    expect(payload.type).toBe('catalog');
    expect(payload.component).toBeUndefined();
  });

  it('keeps the page path for a menu', () => {
    const payload = toMenuPayload({
      ...baseValues,
      component: ' /system/user/list ',
      type: 'menu',
    });

    expect(payload.component).toBe('/system/user/list');
  });

  it('keeps the url for embedded and link menus', () => {
    expect(
      toMenuPayload({
        ...baseValues,
        component: 'https://doc.vben.pro',
        type: 'embedded',
      }).component,
    ).toBe('https://doc.vben.pro');

    expect(
      toMenuPayload({
        ...baseValues,
        component: 'https://github.com',
        type: 'link',
      }).component,
    ).toBe('https://github.com');
  });

  it('defaults to a menu when type is missing', () => {
    expect(toMenuPayload({ ...baseValues }).type).toBe('menu');
  });

  it('normalizes role and permission grant ids', () => {
    const payload = toMenuPayload({
      ...baseValues,
      permissionIds: [3, '3', 4],
      roleIds: [1, '1', 2, 0, -1, null],
    });

    expect(payload.roleIds).toEqual([1, 2]);
    expect(payload.permissionIds).toEqual([3, 4]);
  });
});

describe('toIdArray', () => {
  it('drops invalid values and defaults to an empty array', () => {
    expect(toIdArray([1, '2', 2, 0, -1, null, 'x'])).toEqual([1, 2]);
    expect(toIdArray(undefined)).toEqual([]);
  });
});
