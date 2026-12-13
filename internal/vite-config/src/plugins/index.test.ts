import { describe, expect, it } from 'vitest';

import { loadApplicationPlugins } from './index';

describe('application plugins', () => {
  it('does not install the temporary form field slot migration warning', async () => {
    const plugins = await loadApplicationPlugins({
      isBuild: false,
      html: false,
      dayjs: false,
      i18n: false,
      injectAppLoading: false,
      license: false,
    });

    expect(plugins).not.toContainEqual(
      expect.objectContaining({
        name: 'vite:form-field-slot-migration-warning',
      }),
    );
  });
});
