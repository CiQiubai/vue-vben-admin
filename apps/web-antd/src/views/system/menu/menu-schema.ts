import type { VbenFormSchema } from '#/adapter/form';
import type {
  MenuDetail,
  MenuLanguageItem,
  MenuListItem,
  MenuPermissionItem,
  MenuRoleItem,
  MenuType,
} from '#/api';

import { $t, $te, i18n } from '@vben/locales';

import {
  languageOptions,
  normalizeLanguage,
  resolveLanguageText,
  SYSTEM_LANGUAGES,
} from '../language';

export { normalizeLanguage };

/** TreeSelect 需要的父级选项 */
export interface MenuParentOption {
  children?: MenuParentOption[];
  label: string;
  value: number;
}

/**
 * 支持的多语言标记，需与后端 SupportedLanguages 保持一致。
 */
export const MENU_LANGUAGES = SYSTEM_LANGUAGES;

/** 语言下拉选项，语言名用其母语书写，便于任何界面语言下识别 */
export function menuLanguageOptions(): { label: string; value: string }[] {
  return languageOptions();
}

/**
 * 菜单标题为纯文本；命中当前语言的多语言文案时优先展示该文案。
 * 兼容历史数据：标题仍是 i18n key 时按前端语言翻译。
 */
export function resolveMenuTitle(
  title?: string,
  multilinguals?: MenuLanguageItem[],
): string {
  const language = normalizeLanguage(i18n.global.locale.value);
  if (language) {
    const hit = multilinguals?.find(
      (item) =>
        normalizeLanguage(item.language) === language && item.name?.trim(),
    );
    if (hit) {
      return hit.name;
    }
  }

  if (!title) {
    return '';
  }
  return $te(title) ? $t(title) : title;
}

/** 角色多选选项 */
export function toRoleOptions(
  roles: Array<{ id: number | string; name: string }>,
) {
  return roles.map((role) => ({ label: role.name, value: Number(role.id) }));
}

/** 权限多选选项，显示名称与表达式 */
export function toPermissionOptions(
  permissions: Array<{
    expression: string;
    id: number | string;
    multilinguals?: Array<{
      description?: string;
      language: string;
      name: string;
    }>;
    name: string;
  }>,
) {
  return permissions.map((permission) => ({
    label: `${resolveLanguageText(
      permission.name,
      permission.multilinguals,
      'name',
    )} (${permission.expression})`,
    value: Number(permission.id),
  }));
}

/** 表单里的类型选项，顺序与参考页的标签一致 */
export function menuTypeOptions(): { label: string; value: MenuType }[] {
  return [
    { label: $t('page.system.menu.typeCatalog'), value: 'catalog' },
    { label: $t('page.system.menu.typeMenu'), value: 'menu' },
    { label: $t('page.system.menu.typeEmbedded'), value: 'embedded' },
    { label: $t('page.system.menu.typeLink'), value: 'link' },
  ];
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
      label: resolveMenuTitle(item.title, item.multilinguals),
      value: item.id,
    }));
}

/**
 * 把多选值规整成正整数 id 数组，去重并剔除无效值。
 */
export function toIdArray(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return [
    ...new Set(
      value.map(Number).filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
}

/**
 * 规整多语言标题：剔除空行、去空白，同一语言只保留第一条。
 */
export function toLanguageItems(value: unknown): MenuLanguageItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const items: MenuLanguageItem[] = [];
  for (const row of value) {
    const language = normalizeLanguage(row?.language);
    const name = typeof row?.name === 'string' ? row.name.trim() : '';
    if (!language || !name || seen.has(language)) {
      continue;
    }
    seen.add(language);
    items.push({ language, name });
  }

  return items;
}

/**
 * 详情转表单值：把 roles / permissions 还原成多选需要的 id 数组。
 */
export function toMenuFormValues(detail: MenuDetail): Record<string, any> {
  return {
    ...detail,
    multilinguals: detail.multilinguals ?? [],
    permissionIds: detail.permissions?.map((item) => item.id) ?? [],
    roleIds: detail.roles?.map((item) => item.id) ?? [],
  };
}

/**
 * 表单值转后端请求体：空字符串统一转 undefined，目录不提交 component（地址即目录为空）。
 */
export function toMenuPayload(values: Record<string, any>) {
  const type = (values.type ?? 'menu') as MenuType;
  return {
    affixTab: Boolean(values.affixTab),
    component:
      type === 'catalog' ? undefined : values.component?.trim() || undefined,
    hideInMenu: Boolean(values.hideInMenu),
    icon: values.icon?.trim() || undefined,
    keepAlive: Boolean(values.keepAlive),
    multilinguals: toLanguageItems(values.multilinguals),
    name: String(values.name ?? '').trim(),
    parentId: values.parentId ?? undefined,
    path: String(values.path ?? '').trim(),
    permissionIds: toIdArray(values.permissionIds),
    redirect: values.redirect?.trim() || undefined,
    roleIds: toIdArray(values.roleIds),
    sort: Number(values.sort ?? 0),
    status: Boolean(values.status),
    title: String(values.title ?? '').trim(),
    type,
  };
}

export function createMenuFormSchema(
  parentOptions: MenuParentOption[],
  roleOptions: MenuRoleItem[] = [],
  permissionOptions: MenuPermissionItem[] = [],
): VbenFormSchema[] {
  return [
    {
      component: 'RadioGroup',
      componentProps: {
        buttonStyle: 'solid',
        optionType: 'button',
        options: menuTypeOptions(),
      },
      defaultValue: 'menu',
      fieldName: 'type',
      formItemClass: 'col-span-1 md:col-span-2',
      label: $t('page.system.menu.type'),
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
        placeholder: $t('page.system.menu.menuTitlePlaceholder'),
      },
      fieldName: 'title',
      label: $t('page.system.menu.menuTitle'),
      rules: 'required',
    },
    {
      arrayProps: {
        addButtonText: $t('page.system.menu.addLanguage'),
        emptyText: $t('page.system.menu.noLanguage'),
      },
      children: [
        {
          colWidth: '180px',
          component: 'Select',
          componentProps: {
            options: menuLanguageOptions(),
            placeholder: $t('page.system.menu.languagePlaceholder'),
          },
          fieldName: 'language',
          label: $t('page.system.menu.language'),
          rules: 'selectRequired',
        },
        {
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.languageNamePlaceholder'),
          },
          fieldName: 'name',
          label: $t('page.system.menu.languageName'),
          rules: 'required',
        },
      ],
      defaultValue: [],
      fieldName: 'multilinguals',
      formItemClass: 'col-span-1 md:col-span-2',
      help: $t('page.system.menu.multilingualHelp'),
      label: $t('page.system.menu.multilingualTitle'),
      type: 'array',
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
      dependencies: {
        resolve: ({ values }) => ({
          rules: values.type === 'catalog' ? undefined : 'required',
          show: values.type !== 'catalog',
        }),
        triggerFields: ['type'],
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
      component: 'IconPicker',
      componentProps: {
        placeholder: $t('page.system.menu.iconPlaceholder'),
      },
      fieldName: 'icon',
      label: $t('page.system.menu.icon'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        mode: 'multiple',
        optionFilterProp: 'label',
        options: toRoleOptions(roleOptions),
        placeholder: $t('page.system.menu.rolesPlaceholder'),
        showSearch: true,
      },
      fieldName: 'roleIds',
      label: $t('page.system.menu.roles'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        mode: 'multiple',
        optionFilterProp: 'label',
        options: toPermissionOptions(permissionOptions),
        placeholder: $t('page.system.menu.permissionsPlaceholder'),
        showSearch: true,
      },
      fieldName: 'permissionIds',
      label: $t('page.system.menu.permissions'),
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
      component: 'RadioGroup',
      componentProps: {
        buttonStyle: 'solid',
        optionType: 'button',
        options: [
          { label: $t('common.enabled'), value: true },
          { label: $t('common.disabled'), value: false },
        ],
      },
      defaultValue: true,
      fieldName: 'status',
      label: $t('page.system.menu.status'),
    },
    {
      component: 'Divider',
      fieldName: 'otherSettings',
      formItemClass: 'col-span-1 md:col-span-2',
      hideLabel: true,
      renderComponentContent: () => ({
        default: () => $t('page.system.menu.otherSettings'),
      }),
    },
    {
      component: 'Checkbox',
      defaultValue: false,
      fieldName: 'keepAlive',
      formItemClass: 'pl-[100px]',
      hideLabel: true,
      renderComponentContent: () => ({
        default: () => $t('page.system.menu.keepAlive'),
      }),
    },
    {
      component: 'Checkbox',
      defaultValue: false,
      fieldName: 'affixTab',
      formItemClass: 'pl-[100px]',
      hideLabel: true,
      renderComponentContent: () => ({
        default: () => $t('page.system.menu.affixTab'),
      }),
    },
    {
      component: 'Checkbox',
      defaultValue: false,
      fieldName: 'hideInMenu',
      formItemClass: 'pl-[100px]',
      hideLabel: true,
      renderComponentContent: () => ({
        default: () => $t('page.system.menu.hideInMenu'),
      }),
    },
  ];
}
