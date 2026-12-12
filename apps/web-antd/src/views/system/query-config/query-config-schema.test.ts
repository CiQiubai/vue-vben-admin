import type { QueryEntityConfigItem } from '#/api';

import { i18n } from '@vben/locales';

import { afterEach, describe, expect, it } from 'vitest';

import {
  createEntityFormState,
  currentQueryLanguage,
  toEntityPayload,
  toLanguagePayload,
} from './query-config-schema';

describe('queryConfigSchema', () => {
  it('round-trips entity config through form state', () => {
    const entity: QueryEntityConfigItem = {
      entityKey: 'user',
      fields: [
        {
          isKey: false,
          key: 'userName',
          label: 'User name',
          languages: [{ language: 'zh-CN', name: '用户名' }],
          showInQuery: false,
          type: 'text',
        },
      ],
      label: 'User',
      languages: [{ language: 'en-US', name: 'Users' }],
      showInQuery: true,
    };

    const state = createEntityFormState(entity);

    expect(state.names['en-US']).toBe('Users');
    expect(state.fields[0]?.names['zh-CN']).toBe('用户名');

    expect(toEntityPayload(state)).toEqual({
      fields: [
        {
          key: 'userName',
          languages: [{ language: 'zh-CN', name: '用户名' }],
          showInQuery: false,
        },
      ],
      languages: [{ language: 'en-US', name: 'Users' }],
      showInQuery: true,
    });
  });

  it('drops blank and unsupported languages', () => {
    expect(
      toLanguagePayload({
        'en-US': ' Users ',
        'ja-JP': 'ユーザー',
        'zh-CN': '   ',
      }),
    ).toEqual([{ language: 'en-US', name: 'Users' }]);
  });
});

describe('currentQueryLanguage', () => {
  afterEach(() => {
    i18n.global.locale.value = '';
  });

  it('normalizes the locale and falls back to the first supported language', () => {
    i18n.global.locale.value = 'en';
    expect(currentQueryLanguage()).toBe('en-US');

    i18n.global.locale.value = 'zh';
    expect(currentQueryLanguage()).toBe('zh-CN');

    i18n.global.locale.value = '';
    expect(currentQueryLanguage()).toBe('zh-CN');
  });
});
