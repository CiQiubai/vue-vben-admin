import type { VbenFormSchema } from '#/adapter/form';
import type { MenuListItem } from '#/api';

import { $t } from '@vben/locales';

/** TreeSelect 需要的父级选项 */
export interface MenuParentOption {
  children?: MenuParentOption[];
  label: string;
  value: number;
}

/**
 * 把菜单树转换为父级下拉选项，排除自身及其子孙节点，避免把菜单挂到自己下面。
 */
export function buildParentOptions(
  items: MenuListItem[],
  excludeId?: number,
): MenuParentOption[] {
  return items
    .filter((item) => item.id !== excludeId)
    .map((item) => ({
      children: buildParentOptions(item.children ?? [], excludeId),
      label: item.name,
      value: item.id,
    }));
}

/**
 * 表单值转后端请求体：空字符串统一转 undefined，目录节点的 component 因此为空。
 */
export function toMenuPayload(values: Record<string, any>) {
  return {
    affixTab: Boolean(values.affixTab),
    authority: values.authority?.trim() || undefined,
    component: values.component?.trim() || undefined,
    hideInMenu: Boolean(values.hideInMenu),
    icon: values.icon?.trim() || undefined,
    keepAlive: Boolean(values.keepAlive),
    name: String(values.name ?? '').trim(),
    parentId: values.parentId ?? undefined,
    path: String(values.path ?? '').trim(),
    redirect: values.redirect?.trim() || undefined,
    sort: Number(values.sort ?? 0),
    status: Boolean(values.status),
    title: String(values.title ?? '').trim(),
  };
}

export function createMenuFormSchema(
  parentOptions: MenuParentOption[],
): VbenFormSchema[] {
  return [
    {
      component: 'TreeSelect',
      componentProps: {
        allowClear: true,
        class: 'w-full',
        placeholder: $t('page.system.menu.parentPlaceholder'),
        treeData: parentOptions,
        treeDefaultExpandAll: true,
      },
      fieldName: 'parentId',
      label: $t('page.system.menu.parent'),
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.menu.routeNamePlaceholder'),
      },
      fieldName: 'name',
      label: $t('page.system.menu.routeName'),
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.menu.routePathPlaceholder'),
      },
      fieldName: 'path',
      label: $t('page.system.menu.routePath'),
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.menu.componentPlaceholder'),
      },
      fieldName: 'component',
      label: $t('page.system.menu.component'),
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.menu.redirectPlaceholder'),
      },
      fieldName: 'redirect',
      label: $t('page.system.menu.redirect'),
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.menu.menuTitlePlaceholder'),
      },
      fieldName: 'title',
      label: $t('page.system.menu.menuTitle'),
      rules: 'required',
    },
    {
      component: 'IconPicker',
      componentProps: {
        placeholder: $t('page.system.menu.iconPlaceholder'),
      },
      fieldName: 'icon',
      label: $t('page.system.menu.icon'),
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.menu.authorityPlaceholder'),
      },
      fieldName: 'authority',
      label: $t('page.system.menu.authority'),
    },
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 0,
      },
      defaultValue: 0,
      fieldName: 'sort',
      label: $t('page.system.menu.sort'),
    },
    {
      component: 'Switch',
      defaultValue: false,
      fieldName: 'hideInMenu',
      label: $t('page.system.menu.hideInMenu'),
    },
    {
      component: 'Switch',
      defaultValue: false,
      fieldName: 'keepAlive',
      label: $t('page.system.menu.keepAlive'),
    },
    {
      component: 'Switch',
      defaultValue: false,
      fieldName: 'affixTab',
      label: $t('page.system.menu.affixTab'),
    },
    {
      component: 'Switch',
      defaultValue: true,
      fieldName: 'status',
      label: $t('page.system.menu.status'),
    },
  ];
}
