import type { MenuDetail } from '#/api';

import { i18n } from '@vben/locales';

import { afterEach, describe, expect, it } from 'vitest';

import {
  createMenuFormSchema,
  normalizeLanguage,
  resolveMenuTitle,
  toIdArray,
  toMenuFormValues,
  toMenuPayload,
} from './menu-schema';

const baseValues = {
  name: 'SystemUser',
  path: '/system/user',
  title: 'page.system.user.title',
};

function createDetail(overrides: Partial<MenuDetail> = {}): MenuDetail {
  return {
    affixTab: false,
    component: '/system/user/list',
    hideInMenu: false,
    id: '1',
    keepAlive: false,
    multilinguals: [],
    name: 'SystemUser',
    path: '/system/user',
    permissions: [],
    roles: [],
    sort: 0,
    status: true,
    title: 'page.system.user.title',
    type: 'menu',
    ...overrides,
  };
}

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

    expect(payload.roleIds).toEqual(['1', '2']);
    expect(payload.permissionIds).toEqual(['3', '4']);
  });
});

describe('toIdArray', () => {
  it('drops invalid values and defaults to an empty array', () => {
    expect(toIdArray([1, '2', 2, 0, -1, null, 'x'])).toEqual(['1', '2']);
    expect(toIdArray(undefined)).toEqual([]);
  });
});

describe('normalizeLanguage', () => {
  it('matches supported languages exactly or by primary tag', () => {
    expect(normalizeLanguage('zh-CN')).toBe('zh-CN');
    expect(normalizeLanguage('zh-cn')).toBe('zh-CN');
    expect(normalizeLanguage('zh')).toBe('zh-CN');
    expect(normalizeLanguage('zh-Hans-CN')).toBe('zh-CN');
    expect(normalizeLanguage('en')).toBe('en-US');
    expect(normalizeLanguage('en-US,en;q=0.9')).toBe('en-US');
  });

  it('returns undefined for empty and unsupported values', () => {
    expect(normalizeLanguage('ja-JP')).toBeUndefined();
    expect(normalizeLanguage('')).toBeUndefined();
    expect(normalizeLanguage(undefined)).toBeUndefined();
  });
});

describe('toMenuFormValues', () => {
  it('restores role and permission ids', () => {
    const values = toMenuFormValues(
      createDetail({
        permissions: [{ expression: 'sys:user:list', id: '3', name: '列表' }],
        roles: [{ id: '2', name: 'Admin' }],
      }),
    );

    expect(values.roleIds).toEqual(['2']);
    expect(values.permissionIds).toEqual(['3']);
  });
});

describe('resolveMenuTitle', () => {
  afterEach(() => {
    i18n.global.locale.value = '';
  });

  it('prefers the multilingual title of the current locale', () => {
    i18n.global.locale.value = 'zh-CN';

    expect(
      resolveMenuTitle('page.system.user.title', [
        { language: 'en-US', name: 'User Management' },
        { language: 'zh-CN', name: '用户管理' },
      ]),
    ).toBe('用户管理');
  });

  it('matches the current locale by primary tag', () => {
    i18n.global.locale.value = 'en';

    expect(
      resolveMenuTitle('page.system.user.title', [
        { language: 'en-US', name: 'User Management' },
      ]),
    ).toBe('User Management');
  });

  it('falls back to the backend title when no translation matches', () => {
    i18n.global.locale.value = 'en-US';

    expect(
      resolveMenuTitle('page.system.user.title', [
        { language: 'zh-CN', name: '用户管理' },
      ]),
    ).toBe('page.system.user.title');
  });

  it('ignores blank translations, missing lists and empty titles', () => {
    i18n.global.locale.value = 'zh-CN';

    expect(
      resolveMenuTitle('用户管理', [{ language: 'zh-CN', name: '  ' }]),
    ).toBe('用户管理');
    expect(resolveMenuTitle('用户管理')).toBe('用户管理');
    expect(resolveMenuTitle()).toBe('');
  });
});

describe('createMenuFormSchema', () => {
  it('edits only the current-language title and uses MultiBaseData for roles and permissions', () => {
    const schema = createMenuFormSchema([]);
    const fieldNames = schema.map((item) => item.fieldName);

    expect(fieldNames).toContain('title');
    expect(fieldNames).not.toContain('multilinguals');
    expect(schema.some((item) => 'type' in item && item.type === 'array')).toBe(
      false,
    );

    const roleField = schema.find(
      (item): item is Extract<typeof item, { componentProps?: any }> =>
        item.fieldName === 'roleIds' && 'componentProps' in item,
    );
    const permissionField = schema.find(
      (item): item is Extract<typeof item, { componentProps?: any }> =>
        item.fieldName === 'permissionIds' && 'componentProps' in item,
    );
    expect(roleField?.component).toBe('MultiBaseData');
    expect((roleField?.componentProps as any)?.entity).toBe('role');
    expect(permissionField?.component).toBe('MultiBaseData');
    expect((permissionField?.componentProps as any)?.entity).toBe('permission');
    expect((permissionField?.componentProps as any)?.displayFormat).toBe(
      'code-name',
    );
  });
});
