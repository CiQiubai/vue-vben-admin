# 个人中心页面改造（参考 vben.pro）设计

日期：2026-12-06
范围：`apps/web-antd` 的 `/profile` 页面

## 目标

把个人中心从「两张并排的 antd 卡片 + 竖排表单」改成官方演示站（vben.pro）的布局：

- 去掉页面标题条，内容区占满可用高度。
- 左侧 `w-1/6` 卡片：80px 头像、昵称、用户名、分隔线、竖向页签。
- 右侧 `w-5/6` 卡片（`p-8`）：按页签切换内容，表单为标签左置的横向布局。
- 四个页签：基本设置、安全设置、修改密码、新消息提醒。

## 方案

采用 `@vben-core/shadcn-ui`（与参考页相同的 `Card`、`Separator`、`Tabs*`、`VbenAvatar`、`Switch`），
在 `apps/web-antd/package.json` 增加 `"@vben-core/shadcn-ui": "workspace:*"`，执行一次 `pnpm install` 建立 workspace 链接。

页面结构：

```text
Page(auto-content-height)
└─ div.flex.size-full
   ├─ Card.w-1/6.flex-none
   │  ├─ VbenAvatar(size-20) + realName + username
   │  ├─ Separator
   │  └─ Tabs(vertical) / TabsList(grid h-auto) / TabsTrigger(h-12)
   └─ Card.ml-4.w-5/6.flex-auto.p-8
      └─ <当前页签组件 />
```

页签内容：

| 页签 | 组件 | 内容 |
| --- | --- | --- |
| 基本设置 | `base-setting.vue` | 昵称、用户名（只读）、邮箱、角色（只读多选）；按钮「更新基本信息」 |
| 安全设置 | `security-setting.vue` | 账户密码、密保手机、密保问题、MFA 设备开关列表（仅前端状态） |
| 修改密码 | `password-setting.vue` | 原密码、新密码、确认新密码；按钮「更新密码」 |
| 新消息提醒 | `notification-setting.vue` | 账户密码、系统消息、待办任务开关列表（仅前端状态） |

数据与交互：

- 左侧资料取自 `userStore.userInfo`（`avatar`/`realName`/`username`），头像缺省用 `preferences.app.defaultAvatar`。
- 基本设置挂载时调用 `getProfileApi()` 回填，保存调用 `updateProfileApi()`，成功后沿用现有的
  `syncUserInfo` 逻辑同步 `userStore`，顶栏立即生效。
- 修改密码沿用 `changePasswordApi()` 与两次输入一致性校验。
- 安全设置、新消息提醒没有后端接口，按已确认的「只读占位」处理：开关只改组件内状态，不落库。

国际化（`zh-CN/page.json`、`en-US/page.json` 的 `page.profile`）：

- 新增页签文案、角色字段、安全/消息条目文案。
- `saveProfile` 改为「更新基本信息 / Update Basic Info」，`savePassword` 改为「更新密码 / Update Password」。

## 非目标

- 不改后端接口、权限、菜单。
- 不做头像上传。
- 不让安全设置、新消息提醒持久化。

## 已否决的方案

- 只保留基本设置 + 修改密码两个页签：用户要求与参考页一样四个页签。
- 只用 ant-design-vue + Tailwind 模拟：用户选择 1:1 使用 shadcn 组件。

## 验证

- `pnpm --filter @vben/web-antd typecheck`
- 本地打开 `/profile`，逐页签截图比对参考页结构；确认保存资料、修改密码仍可用。
