import type { QueryEntityConfigItem } from '#/api';

import { i18n } from '@vben/locales';

import { afterEach, describe, expect, it } from 'vitest';

import {
  createEntityFormState,
  createListConfigFormState,
  currentQueryLanguage,
  diffLanguagePayload,
  toEntityPayload,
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
      nameEditable: false,
      showInQuery: true,
      type: 'number',
    },
    {
      defaultColumn: false,
      isKey: false,
      key: 'creatorId',
      label: '创建人 ID',
      languages: [
        { language: 'zh-CN', name: '创建人' },
        { language: 'en-US', name: 'Creator' },
      ],
      nameEditable: true,
      showInQuery: true,
      type: 'reference',
    },
    {
      defaultColumn: false,
      isKey: false,
      key: 'creatorId.nickName',
      label: '创建人·昵称',
      languages: [],
      nameEditable: false,
      parentKey: 'creatorId',
      showInQuery: false,
      type: 'text',
    },
    {
      defaultColumn: false,
      isKey: false,
      key: 'creatorName',
      label: '创建人',
      languages: [{ language: 'zh-CN', name: '创建人' }],
      nameEditable: false,
      showInQuery: true,
      type: 'text',
    },
  ],
  label: '角色',
  languages: [
    { language: 'zh-CN', name: '角色' },
    { language: 'en-US', name: 'Roles' },
  ],
  showInQuery: true,
};

function requireField(
  fields: ReturnType<typeof createEntityFormState>['fields'],
  key: string,
) {
  const field = fields.find((item) => item.key === key);
  if (!field) {
    throw new Error(`Missing field ${key}`);
  }
  return field;
}

describe('queryConfigSchema', () => {
  it('entity form returns null when unchanged and submits only changed names', () => {
    const initial = createEntityFormState(entity);
    const state = createEntityFormState(entity);

    expect(state.fields.map((field) => field.key)).toEqual([
      'id',
      'creatorId',
      'creatorName',
    ]);
    expect(state.names['zh-CN']).toBe('角色');
    expect(toEntityPayload(state, initial)).toBeNull();

    state.names['zh-CN'] = '角色管理';
    requireField(state.fields, 'creatorId').names['zh-CN'] = '创建者';
    requireField(state.fields, 'creatorName').names['zh-CN'] =
      '不可编辑计算字段';

    expect(toEntityPayload(state, initial)).toEqual({
      fields: [
        {
          key: 'creatorId',
          languages: [{ language: 'zh-CN', name: '创建者' }],
        },
      ],
      languages: [{ language: 'zh-CN', name: '角色管理' }],
    });
  });

  it('list config returns null when unchanged and submits only changed fields and properties', () => {
    const initial = createListConfigFormState(entity);
    const state = createListConfigFormState(entity);

    expect(state.fields.map((field) => field.key)).toEqual([
      'id',
      'creatorId',
      'creatorId.nickName',
      'creatorName',
    ]);
    expect(toListConfigPayload(state, initial)).toBeNull();

    requireField(state.fields, 'id').showInQuery = false;
    requireField(state.fields, 'creatorId').names['zh-CN'] = '制单人';
    requireField(state.fields, 'creatorId.nickName').defaultColumn = true;
    requireField(state.fields, 'creatorName').defaultColumn = true;

    expect(toListConfigPayload(state, initial)).toEqual({
      fields: [
        { key: 'id', showInQuery: false },
        {
          key: 'creatorId',
          languages: [{ language: 'zh-CN', name: '制单人' }],
        },
        { defaultColumn: true, key: 'creatorId.nickName' },
        { defaultColumn: true, key: 'creatorName' },
      ],
    });
  });

  it('diffs only supported languages and emits empty string when clearing a language', () => {
    expect(
      diffLanguagePayload(
        {
          'en-US': ' Users ',
          'ja-JP': 'ユーザー',
          'zh-CN': '   ',
        },
        {
          'en-US': 'Users',
          'zh-CN': '用户',
        },
      ),
    ).toEqual([{ language: 'zh-CN', name: '' }]);

    expect(
      diffLanguagePayload(
        { 'en-US': 'Users', 'zh-CN': ' 用户 ' },
        { 'en-US': 'Users', 'zh-CN': '用户' },
      ),
    ).toBeUndefined();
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
