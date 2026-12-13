import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    children: [
      {
        component: () => import('#/views/system/user/list.vue'),
        meta: {
          icon: 'lucide:users',
          order: 1,
          title: $t('page.system.user.title'),
        },
        name: 'SystemUser',
        path: '/system/user',
      },
      {
        component: () => import('#/views/system/user/create.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:user-plus',
          order: 2,
          title: $t('page.system.user.createTitle'),
        },
        name: 'SystemUserCreate',
        path: '/system/user/create',
      },
      {
        component: () => import('#/views/system/role/list.vue'),
        meta: {
          icon: 'lucide:shield',
          order: 3,
          title: $t('page.system.role.title'),
        },
        name: 'SystemRole',
        path: '/system/role',
      },
      {
        component: () => import('#/views/system/role/create.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:shield-plus',
          order: 4,
          title: $t('page.system.role.createTitle'),
        },
        name: 'SystemRoleCreate',
        path: '/system/role/create',
      },
      {
        component: () => import('#/views/system/permission/list.vue'),
        meta: {
          icon: 'lucide:key',
          order: 5,
          title: $t('page.system.permission.title'),
        },
        name: 'SystemPermission',
        path: '/system/permission',
      },
      {
        component: () => import('#/views/system/permission/create.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:key-round',
          order: 6,
          title: $t('page.system.permission.createTitle'),
        },
        name: 'SystemPermissionCreate',
        path: '/system/permission/create',
      },
      {
        component: () => import('#/views/system/menu/list.vue'),
        meta: {
          authority: ['Administrator'],
          icon: 'lucide:list-tree',
          order: 7,
          title: $t('page.system.menu.title'),
        },
        name: 'SystemMenu',
        path: '/system/menu',
      },
      {
        component: () => import('#/views/system/menu/create.vue'),
        meta: {
          authority: ['Administrator'],
          hideInMenu: true,
          icon: 'lucide:list-plus',
          order: 13,
          title: $t('page.system.menu.createTitle'),
        },
        name: 'SystemMenuCreate',
        path: '/system/menu/create',
      },
      {
        component: () => import('#/views/system/menu/edit.vue'),
        meta: {
          authority: ['Administrator'],
          hideInMenu: true,
          icon: 'lucide:pencil',
          order: 14,
          title: $t('page.system.menu.editTitle'),
        },
        name: 'SystemMenuEdit',
        path: '/system/menu/edit/:id',
      },
      {
        component: () => import('#/views/system/query-config/list.vue'),
        meta: {
          authority: ['Administrator'],
          icon: 'lucide:sliders-horizontal',
          order: 15,
          title: $t('page.system.queryConfig.title'),
        },
        name: 'SystemQueryConfig',
        path: '/system/query-config',
      },
      {
        component: () => import('#/views/system/query-config/entity.vue'),
        meta: {
          authority: ['Administrator'],
          hideInMenu: true,
          icon: 'lucide:sliders-horizontal',
          order: 16,
          title: $t('page.system.queryConfig.entityConfigTitle'),
        },
        name: 'SystemQueryConfigEntity',
        path: '/system/query-config/entity/:entityKey',
      },
      {
        component: () => import('#/views/system/query-config/list-config.vue'),
        meta: {
          authority: ['Administrator'],
          hideInMenu: true,
          icon: 'lucide:sliders-horizontal',
          order: 17,
          title: $t('page.advancedQuery.listConfig'),
        },
        name: 'SystemQueryConfigListConfig',
        path: '/system/query-config/list/:entityKey',
      },
      {
        component: () => import('#/views/system/user/view.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:eye',
          order: 7,
          title: $t('page.system.user.viewTitle'),
        },
        name: 'SystemUserView',
        path: '/system/user/view/:id',
      },
      {
        component: () => import('#/views/system/user/edit.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:pencil',
          order: 8,
          title: $t('page.system.user.editTitle'),
        },
        name: 'SystemUserEdit',
        path: '/system/user/edit/:id',
      },
      {
        component: () => import('#/views/system/role/view.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:eye',
          order: 9,
          title: $t('page.system.role.viewTitle'),
        },
        name: 'SystemRoleView',
        path: '/system/role/view/:id',
      },
      {
        component: () => import('#/views/system/role/edit.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:pencil',
          order: 10,
          title: $t('page.system.role.editTitle'),
        },
        name: 'SystemRoleEdit',
        path: '/system/role/edit/:id',
      },
      {
        component: () => import('#/views/system/permission/view.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:eye',
          order: 11,
          title: $t('page.system.permission.viewTitle'),
        },
        name: 'SystemPermissionView',
        path: '/system/permission/view/:id',
      },
      {
        component: () => import('#/views/system/permission/edit.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:pencil',
          order: 12,
          title: $t('page.system.permission.editTitle'),
        },
        name: 'SystemPermissionEdit',
        path: '/system/permission/edit/:id',
      },
    ],
    meta: {
      icon: 'lucide:settings',
      order: 10,
      title: $t('page.system.title'),
    },
    name: 'System',
    path: '/system',
  },
];

export default routes;
