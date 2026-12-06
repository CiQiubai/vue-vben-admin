import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    component: () => import('#/views/profile/index.vue'),
    meta: {
      hideInMenu: true,
      icon: 'lucide:user',
      order: 100,
      title: $t('page.profile.title'),
    },
    name: 'Profile',
    path: '/profile',
  },
];

export default routes;
