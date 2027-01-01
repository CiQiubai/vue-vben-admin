import type { RouteRecordRaw } from 'vue-router';

import { traverseTreeValues } from '@vben/utils';

import { coreRoutes, fallbackNotFoundRoute } from './core';

/** 初始路由：基本路由 + 404 兜底路由（业务路由在 backend 模式下由 /api/menu/all 动态生成） */
const routes: RouteRecordRaw[] = [...coreRoutes, fallbackNotFoundRoute];

/** 基本路由名称集合，不进入权限拦截 */
const coreRouteNames = traverseTreeValues(coreRoutes, (route) => route.name);

/** 静态权限路由为空（全量菜单由后端下发） */
const accessRoutes: RouteRecordRaw[] = [];

export { accessRoutes, coreRouteNames, routes };
