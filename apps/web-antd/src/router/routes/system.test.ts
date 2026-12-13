import { describe, expect, it } from 'vitest';

import systemRoutes from './modules/system';

describe('system routes', () => {
  it('registers list configuration on a hidden route', () => {
    const listConfigRoute = systemRoutes
      .flatMap((route) => ('children' in route ? (route.children ?? []) : []))
      .find((route) => route.name === 'SystemQueryConfigListConfig');

    expect(listConfigRoute).toMatchObject({
      meta: { hideInMenu: true },
      name: 'SystemQueryConfigListConfig',
      path: '/system/query-config/list/:entityKey',
    });
  });
});
