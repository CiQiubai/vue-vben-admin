import { $t, changeLocale } from '@vben/locales';
import { flushPreferences, preferences } from '@vben/preferences';
import { useTabbarStore } from '@vben/stores';

import { globalShareState } from '@vben-core/shared/global-state';

/**
 * 切换应用语言。
 *
 * 后端数据按 Accept-Language 返回，切换语言后必须刷新界面才能让所有页面生效。
 * 如果当前存在已打开的页签，先确认，再清空页签并刷新。
 */
export async function changeAppLocale(value?: string, onApplied?: () => void) {
  if (!value || value === preferences.app.locale) return false;

  const tabbarStore = useTabbarStore();
  if (tabbarStore.tabs.length > 0) {
    const content = $t('preferences.localeChangeContent');
    const confirm = globalShareState.getMessage().confirm;
    if (!confirm) {
      throw new Error(
        'Cannot change locale because no confirmation dialog is configured.',
      );
    }

    const confirmed = await confirm({
      title: $t('preferences.localeChangeTitle'),
      content,
      okText: $t('common.confirm'),
      cancelText: $t('common.cancel'),
    });

    if (!confirmed) return false;
  }

  try {
    const applied = await changeLocale(value, onApplied);
    if (applied) {
      // 清空页签，避免刷新后 sessionStorage 恢复旧语言的页签标题。
      tabbarStore.$reset();
      // 偏好设置默认是防抖写入，必须立即落盘后再刷新，否则重启仍是旧语言。
      await flushPreferences();
      window.location.reload();
    }
    return applied;
  } catch (error) {
    console.error(error);
    return false;
  }
}
