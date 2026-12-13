import type { QueryEntityConfigItem } from '#/api';

import { i18n } from '@vben/locales';

import { afterEach, describe, expect, it } from 'vitest';

import {
  createEntityFormState,
  createListConfigFormState,
  currentQueryLanguage,
  toEntityPayload,
  toLanguagePayload,
  toListConfigPayload,
} from './query-config-schema';

const entity: QueryEntityConfigItem = {
  entityKey: 'role',
  fields: [
    {
      defaultColumn: false,
      isKey: true,
      key: 'id',
      label: 'ID',
      languages: [],
      showInQuery: true,
      type: 'number',
    },
    {
      defaultColumn: false,
      isKey: false,
      key: 'creatorId',
      label: '创建人 ID',
      languages: [],
      showInQuery: true,
      type: 'reference',
    },
    {
      defaultColumn: false,
      isKey: false,
      key: 'creatorId.nickName',
      label: '创建人·昵称',
      languages: [{ language: 'zh-CN', name: '创建人昵称' }],
      parentKey: 'creatorId',
      showInQuery: false,
      type: 'text',
    },
  ],
  label: '角色',
  languages: [{ language: 'zh-CN', name: '角色' }],
  showInQuery: true,
};

describe('queryConfigSchema', () => {
  it('entity form keeps own fields and submits names only', () => {
    const state = createEntityFormState(entity);

    expect(state.fields.map((field) => field.key)).toEqual(['id', 'creatorId']);
    expect(state.names['zh-CN']).toBe('角色');

    expect(toEntityPayload(state)).toEqual({
      fields: [
        { key: 'id', languages: [] },
        { key: 'creatorId', languages: [] },
      ],
      languages: [{ language: 'zh-CN', name: '角色' }],
    });
  });

  it('list config includes reference sub-fields with their switches', () => {
    const state = createListConfigFormState(entity);

    expect(state.fields.map((field) => field.key)).toEqual([
      'id',
      'creatorId',
      'creatorId.nickName',
    ]);

    expect(toListConfigPayload(state)).toEqual({
      fields: [
        { defaultColumn: false, key: 'id', languages: [], showInQuery: true },
        {
          defaultColumn: false,
          key: 'creatorId',
          languages: [],
          showInQuery: true,
        },
        {
          defaultColumn: false,
          key: 'creatorId.nickName',
          languages: [{ language: 'zh-CN', name: '创建人昵称' }],
          showInQuery: false,
        },
      ],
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
