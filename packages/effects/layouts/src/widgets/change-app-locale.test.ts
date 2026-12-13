import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { changeAppLocale } from './change-app-locale';

const mocks = vi.hoisted(() => ({
  changeLocale: vi.fn(),
  confirm: vi.fn(),
  hasConfirm: true,
  flush: vi.fn(),
  locale: 'zh-CN',
  reload: vi.fn(),
  reset: vi.fn(),
  tabs: [] as unknown[],
}));

vi.mock('@vben/locales', () => ({
  $t: (key: string) => key,
  changeLocale: mocks.changeLocale,
}));

vi.mock('@vben/preferences', () => ({
  flushPreferences: mocks.flush,
  preferences: {
    get app() {
      return { locale: mocks.locale };
    },
  },
}));

vi.mock('@vben/stores', () => ({
  useTabbarStore: () => ({
    get tabs() {
      return mocks.tabs;
    },
    $reset: mocks.reset,
  }),
}));

vi.mock('@vben-core/shared/global-state', () => ({
  globalShareState: {
    getMessage: () => ({
      confirm: mocks.hasConfirm ? mocks.confirm : undefined,
    }),
  },
}));

describe('changeAppLocale', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.tabs = [];
    mocks.hasConfirm = true;
    mocks.locale = 'zh-CN';
    mocks.changeLocale.mockResolvedValue(true);
    mocks.confirm.mockResolvedValue(true);
    mocks.flush.mockResolvedValue(undefined);
    vi.stubGlobal('location', { reload: mocks.reload });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does nothing when the locale is unchanged', async () => {
    expect(await changeAppLocale('zh-CN')).toBe(false);
    expect(mocks.changeLocale).not.toHaveBeenCalled();
    expect(mocks.confirm).not.toHaveBeenCalled();
  });

  it('applies the locale and reloads when there are no open tabs', async () => {
    expect(await changeAppLocale('en-US')).toBe(true);
    expect(mocks.changeLocale).toHaveBeenCalledWith('en-US', undefined);
    expect(mocks.confirm).not.toHaveBeenCalled();
    expect(mocks.reset).toHaveBeenCalledOnce();
    expect(mocks.flush).toHaveBeenCalledOnce();
    expect(mocks.reload).toHaveBeenCalledOnce();
  });

  it('asks before switching when tabs are open', async () => {
    mocks.tabs = [{ key: 'home' }];
    mocks.confirm.mockResolvedValue(false);

    expect(await changeAppLocale('en-US')).toBe(false);
    expect(mocks.confirm).toHaveBeenCalledOnce();
    expect(mocks.changeLocale).not.toHaveBeenCalled();
    expect(mocks.reload).not.toHaveBeenCalled();
  });

  it('fails explicitly when tabs are open but no confirmation dialog is configured', async () => {
    mocks.tabs = [{ key: 'home' }];
    mocks.hasConfirm = false;

    await expect(changeAppLocale('en-US')).rejects.toThrow(
      'Cannot change locale because no confirmation dialog is configured.',
    );
    expect(mocks.changeLocale).not.toHaveBeenCalled();
  });

  it('closes tabs and reloads after confirmation', async () => {
    mocks.tabs = [{ key: 'home' }];
    const onApplied = vi.fn();

    expect(await changeAppLocale('en-US', onApplied)).toBe(true);
    expect(mocks.confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        cancelText: 'common.cancel',
        content: 'preferences.localeChangeContent',
        okText: 'common.confirm',
        title: 'preferences.localeChangeTitle',
      }),
    );
    expect(mocks.changeLocale).toHaveBeenCalledWith('en-US', onApplied);
    expect(mocks.reset).toHaveBeenCalledOnce();
    expect(mocks.flush).toHaveBeenCalledOnce();
    expect(mocks.reload).toHaveBeenCalledOnce();
  });

  it('does not reload when the locale request is superseded', async () => {
    mocks.changeLocale.mockResolvedValue(false);

    expect(await changeAppLocale('en-US')).toBe(false);
    expect(mocks.reset).not.toHaveBeenCalled();
    expect(mocks.reload).not.toHaveBeenCalled();
  });
});
