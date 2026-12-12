import { i18n } from '@vben/locales';

import { afterEach, describe, expect, it } from 'vitest';

import {
  createPermissionFormSchema,
  currentPermissionLanguage,
  mergePermissionLanguage,
  resolvePermissionText,
} from './permission-schema';

const stored = [
  { description: 'Manage users', language: 'en-US', name: 'User Management' },
  { description: '管理系统用户', language: 'zh-CN', name: '用户管理' },
];

describe('currentPermissionLanguage', () => {
  afterEach(() => {
    i18n.global.locale.value = '';
  });

  it('normalizes the current locale to a supported language', () => {
    i18n.global.locale.value = 'zh';
    expect(currentPermissionLanguage()).toBe('zh-CN');

    i18n.global.locale.value = 'en-US';
    expect(currentPermissionLanguage()).toBe('en-US');
  });
});

describe('mergePermissionLanguage', () => {
  it('only replaces the current language and keeps the others', () => {
    expect(
      mergePermissionLanguage(stored, 'zh-CN', ' 用户 ', ' 管理用户 '),
    ).toEqual([
      {
        description: 'Manage users',
        language: 'en-US',
        name: 'User Management',
      },
      { description: '管理用户', language: 'zh-CN', name: '用户' },
    ]);
  });

  it('adds a language that was not stored yet', () => {
    const [english] = stored;

    expect(
      mergePermissionLanguage(
        english ? [english] : [],
        'zh-CN',
        '用户管理',
        '管理系统用户',
      ),
    ).toEqual([
      {
        description: 'Manage users',
        language: 'en-US',
        name: 'User Management',
      },
      { description: '管理系统用户', language: 'zh-CN', name: '用户管理' },
    ]);
  });

  it('removes the language when the name is blank', () => {
    expect(
      mergePermissionLanguage(stored, 'zh-CN', '   ', '管理系统用户'),
    ).toEqual([stored[0]]);
  });

  it('keeps the stored values when the language is unknown', () => {
    expect(mergePermissionLanguage(stored, undefined, '用户', '描述')).toEqual(
      stored,
    );
  });

  it('matches stored languages by primary tag', () => {
    expect(
      mergePermissionLanguage(
        [{ language: 'zh', name: '用户管理' }],
        'zh-CN',
        '用户',
        undefined,
      ),
    ).toEqual([{ description: undefined, language: 'zh-CN', name: '用户' }]);
  });
});

describe('resolvePermissionText', () => {
  afterEach(() => {
    i18n.global.locale.value = '';
  });

  it('prefers the multilingual name and description of the current locale', () => {
    i18n.global.locale.value = 'zh-CN';

    expect(resolvePermissionText('SystemUser', 'Manage users', stored)).toEqual(
      {
        description: '管理系统用户',
        name: '用户管理',
      },
    );
  });

  it('matches the current locale by primary tag', () => {
    i18n.global.locale.value = 'en';

    expect(
      resolvePermissionText('系统用户', undefined, [
        { language: 'en-US', name: 'System User', description: 'Manage users' },
      ]),
    ).toEqual({ description: 'Manage users', name: 'System User' });
  });

  it('falls back to the base values when nothing matches', () => {
    i18n.global.locale.value = 'en-US';

    expect(
      resolvePermissionText('系统用户', '系统用户管理', [
        { language: 'zh-CN', name: '系统用户' },
      ]),
    ).toEqual({ description: '系统用户管理', name: '系统用户' });
    expect(resolvePermissionText('系统用户', undefined, undefined)).toEqual({
      description: '',
      name: '系统用户',
    });
  });

  it('ignores blank multilingual values', () => {
    i18n.global.locale.value = 'zh-CN';

    expect(
      resolvePermissionText('SystemUser', 'Manage users', [
        { language: 'zh-CN', name: '  ', description: ' ' },
      ]),
    ).toEqual({ description: 'Manage users', name: 'SystemUser' });
  });
});

describe('createPermissionFormSchema', () => {
  it('edits name and description directly in the current language', () => {
    const schema = createPermissionFormSchema('create');
    const fieldNames = schema.map((item) => item.fieldName);

    expect(fieldNames).toEqual(['name', 'expression', 'description']);
    expect(
      schema.some(
        (item) =>
          ('type' in item && item.type === 'array') || 'children' in item,
      ),
    ).toBe(false);
  });
});
