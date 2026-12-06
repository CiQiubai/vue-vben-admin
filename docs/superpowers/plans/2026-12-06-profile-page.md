# 个人中心页面改造实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 `apps/web-antd` 的 `/profile` 页面改成 vben.pro 个人中心的「左资料/竖向页签 + 右内容卡片」布局，并补齐四个页签。

**Architecture:** 直接用 `@vben-core/shadcn-ui` 的 Card/Tabs/Avatar/Switch 复刻参考页；`index.vue` 只负责布局与页签切换，四个页签拆成独立 SFC。基本设置与修改密码沿用现有 `#/api` 与 `useVbenForm`，安全设置/新消息提醒仅前端状态。

**Tech Stack:** Vue 3 + TypeScript、ant-design-vue（表单/按钮）、`@vben-core/shadcn-ui`、Tailwind、Vben i18n、pnpm workspace。

**Spec:** [docs/superpowers/specs/2026-12-06-profile-page-design.md](../specs/2026-12-06-profile-page-design.md)

## Global Constraints

- 不新增后端接口，不改 `Vben.WebApi`。
- 不新增第三方 npm 包；只加一个 workspace 依赖 `@vben-core/shadcn-ui`。
- 所有文案走 `$t('page.profile.…')`，中英文都要补。
- 视觉取值固定：左卡片 `w-1/6 flex-none`、右卡片 `ml-4 w-5/6 flex-auto p-8`、头像 `size-20`、页签按钮 `h-12`、基本设置表单标签宽 100、修改密码标签宽 130。
- 本仓库 `Vben.Web` 当前已有多处未提交改动。除非用户明确要求，不要提交；需要提交时只 `git add` 本计划涉及的文件。

## Review Focus

- 切换页签会销毁并重建表单组件：切回「基本设置」应重新拉取资料，切回「修改密码」应立即是空表单。
- `roles` 是接口返回到 `setValues` 的多选值：options 在数据返回前为空，必须保证回填后标签正常显示而不是裸值。
- 左侧资料来自 `userStore.userInfo`：保存昵称后左卡片与顶栏都要立即更新。
- 侧栏 `w-1/6` 在窄窗口会挤压：与参考页一致，不做额外响应式。
- 中文/英文切换时页签与占位文案跟着变。

---

### Task 1: 增加 shadcn-ui workspace 依赖

**Files:**

- Modify: `apps/web-antd/package.json`

**Interfaces:**

- Produces: `import { Card, Separator, Tabs, TabsList, TabsTrigger, VbenAvatar, Switch } from '@vben-core/shadcn-ui'` 在 `apps/web-antd` 内可解析。

- [ ] **Step 1: 在 `dependencies` 中按字母序加入依赖**

在 `"@vben-core/typings"` 之前加一行：

```json
"@vben-core/shadcn-ui": "workspace:*",
```

- [ ] **Step 2: 建立 workspace 链接**

Run（在 `Vben.Web` 目录）: `pnpm install --filter @vben/web-antd`

Expected: 退出码 0，且 `apps/web-antd/node_modules/@vben-core/shadcn-ui` 存在（junction/symlink 均可）。

- [ ] **Step 3: 验证解析**

Run: `Test-Path apps/web-antd/node_modules/@vben-core/shadcn-ui/package.json`

Expected: `True`

---

### Task 2: 补齐个人中心 i18n 文案

**Files:**

- Modify: `apps/web-antd/src/locales/langs/zh-CN/page.json`（`page.profile` 块）
- Modify: `apps/web-antd/src/locales/langs/en-US/page.json`（`page.profile` 块）

**Interfaces:**

- Produces: 以下 key 供后续任务使用
  - `page.profile.tabBasic` / `tabSecurity` / `tabPassword` / `tabNotice`
  - `page.profile.roles`
  - `page.profile.security.{accountPassword,phone,question,mfa}.{label,description}`
  - `page.profile.notice.{accountPassword,systemMessage,todoTask}.{label,description}`
- 既有 key `saveProfile`、`savePassword` 的文案改为「更新基本信息」「更新密码」。

- [ ] **Step 1: 中文文案**

在 `page.profile` 中新增（保留既有 key）：

```json
"tabBasic": "基本设置",
"tabSecurity": "安全设置",
"tabPassword": "修改密码",
"tabNotice": "新消息提醒",
"roles": "角色",
"security": {
  "accountPassword": { "label": "账户密码", "description": "当前密码强度：强" },
  "phone": { "label": "密保手机", "description": "未绑定手机" },
  "question": { "label": "密保问题", "description": "未设置密保问题，密保问题可有效保护账户安全" },
  "mfa": { "label": "MFA 设备", "description": "未绑定 MFA 设备，绑定后，可以进行二次确认" }
},
"notice": {
  "accountPassword": { "label": "账户密码", "description": "其他用户的消息将以站内信的形式通知" },
  "systemMessage": { "label": "系统消息", "description": "系统消息将以站内信的形式通知" },
  "todoTask": { "label": "待办任务", "description": "待办任务将以站内信的形式通知" }
}
```

并把 `"saveProfile": "保存资料"` 改为 `"saveProfile": "更新基本信息"`，`"savePassword": "保存密码"` 改为 `"savePassword": "更新密码"`。

- [ ] **Step 2: 英文文案**

对应英文：

```json
"tabBasic": "Basic Settings",
"tabSecurity": "Security Settings",
"tabPassword": "Change Password",
"tabNotice": "Notifications",
"roles": "Roles",
"security": {
  "accountPassword": { "label": "Account Password", "description": "Current password strength: Strong" },
  "phone": { "label": "Security Phone", "description": "No phone number bound" },
  "question": { "label": "Security Question", "description": "No security question set; a security question helps protect your account" },
  "mfa": { "label": "MFA Device", "description": "No MFA device bound; bind one for secondary confirmation" }
},
"notice": {
  "accountPassword": { "label": "Account Password", "description": "Messages from other users are delivered as in-app notifications" },
  "systemMessage": { "label": "System Messages", "description": "System messages are delivered as in-app notifications" },
  "todoTask": { "label": "Todo Tasks", "description": "Todo tasks are delivered as in-app notifications" }
}
```

`saveProfile` → `"Update Basic Info"`，`savePassword` → `"Update Password"`。

- [ ] **Step 3: 校验 JSON**

Run: `node -e "JSON.parse(require('fs').readFileSync('apps/web-antd/src/locales/langs/zh-CN/page.json','utf8'));JSON.parse(require('fs').readFileSync('apps/web-antd/src/locales/langs/en-US/page.json','utf8'));console.log('ok')"`

Expected: `ok`

---

### Task 3: 重写 `index.vue` 为参考页布局

**Files:**

- Modify: `apps/web-antd/src/views/profile/index.vue`

**Interfaces:**

- Consumes: `page.profile.tab*`（Task 2）、`@vben-core/shadcn-ui`（Task 1）
- Produces: 默认导出 `Profile` 页面；按 `activeTab` 渲染 `./base-setting.vue`、`./security-setting.vue`、`./password-setting.vue`、`./notification-setting.vue` 的默认导出组件（Task 4–6）。

- [ ] **Step 1: 用以下结构替换文件内容**

```vue
<script lang="ts" setup>
import { computed, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';
import { preferences } from '@vben/preferences';
import { useUserStore } from '@vben/stores';

import {
  Card,
  Separator,
  Tabs,
  TabsList,
  TabsTrigger,
  VbenAvatar,
} from '@vben-core/shadcn-ui';

import ProfileBaseSetting from './base-setting.vue';
import ProfileNotificationSetting from './notification-setting.vue';
import ProfilePasswordSetting from './password-setting.vue';
import ProfileSecuritySetting from './security-setting.vue';

defineOptions({ name: 'Profile' });

const userStore = useUserStore();
const activeTab = ref('basic');

const tabs = computed(() => [
  { label: $t('page.profile.tabBasic'), value: 'basic' },
  { label: $t('page.profile.tabSecurity'), value: 'security' },
  { label: $t('page.profile.tabPassword'), value: 'password' },
  { label: $t('page.profile.tabNotice'), value: 'notice' },
]);
</script>

<template>
  <Page auto-content-height>
    <div class="flex size-full">
      <Card class="w-1/6 flex-none">
        <div class="mt-4 flex-col-center h-40 gap-4">
          <VbenAvatar
            :src="userStore.userInfo?.avatar ?? preferences.app.defaultAvatar"
            class="size-20"
          />
          <span class="text-lg font-semibold">
            {{ userStore.userInfo?.realName ?? '' }}
          </span>
          <span class="text-sm text-foreground/80">
            {{ userStore.userInfo?.username ?? '' }}
          </span>
        </div>
        <Separator class="my-4" />
        <Tabs v-model="activeTab" orientation="vertical" class="m-4">
          <TabsList class="grid h-auto w-full grid-cols-1 bg-card">
            <TabsTrigger
              v-for="tab in tabs"
              :key="tab.value"
              :value="tab.value"
              class="h-12 justify-start data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {{ tab.label }}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </Card>
      <Card class="ml-4 w-5/6 flex-auto p-8">
        <ProfileBaseSetting v-if="activeTab === 'basic'" />
        <ProfileSecuritySetting v-else-if="activeTab === 'security'" />
        <ProfilePasswordSetting v-else-if="activeTab === 'password'" />
        <ProfileNotificationSetting v-else-if="activeTab === 'notice'" />
      </Card>
    </div>
  </Page>
</template>
```

- [ ] **Step 2: 确认没有残留旧逻辑**

检查文件中不再出现 `loading`、`savingProfile`、`syncUserInfo`、`getProfileApi`、`useVbenForm`，这些已迁移到 Task 4/5 的组件。

- [ ] **Step 3: 验证语言切换**

Run: 本地打开 `/profile`，在偏好设置里切换中文/English。

Expected: 四个页签文案随之切换，无 `page.profile.tab*` 原始 key 漏出。

---

### Task 4: `base-setting.vue`（基本设置）

**Files:**

- Create: `apps/web-antd/src/views/profile/base-setting.vue`

**Interfaces:**

- Consumes: `getProfileApi`、`updateProfileApi`、`UserProfile`；`useVbenForm`、`z`；`useUserStore`
- Produces: 默认导出组件，无 props/emits。

- [ ] **Step 1: 创建组件**

要求（实现细节）：

- `useVbenForm` 配置：`layout: 'horizontal'`、`showDefaultActions: false`、`commonConfig.componentProps.class = 'w-full'`。
- 字段顺序与类型：
  1. `nickName`：`Input`，label `$t('page.profile.nickName')`，placeholder 用 `nickNamePlaceholder`。
  2. `userName`：`Input`，`componentProps.disabled = true`。
  3. `roles`：`Select`，`componentProps: { disabled: true, mode: 'multiple', options: [] }`，label `$t('page.profile.roles')`。
  4. `email`：`Input`，rules 沿用现有：必填 + `.email($t('page.profile.emailInvalid'))`。
- `submit` 调用 `updateProfileApi({ email, nickName })`；成功后调用 `syncUserInfo(profile)` 并 `message.success($t('page.profile.updateProfileSuccess'))`。
- `syncUserInfo(profile: UserProfile)` 保持现有实现：`userStore.setUserInfo({ ...current, email: profile.email ?? '', realName: profile.nickName || profile.userName })`。
- `onMounted`：`getProfileApi()` → `formApi.updateSchema([{ fieldName: 'roles', componentProps: { disabled: true, mode: 'multiple', options: profile.roles.map((role) => ({ label: role, value: role })) } }])` → `formApi.setValues({ email, nickName, roles: profile.roles, userName: profile.userName })`；`loading` 包住表单（`Spin`），`finally` 复位。
- 容器：`<div>` 包 `<Spin :spinning="loading">` 与表单；表单下 `<Button type="primary" class="mt-4" :loading="saving" :disabled="loading" @click="handleSave">{{ $t('page.profile.saveProfile') }}</Button>`。
- 提交校验失败时静默（错误提示由拦截器处理），`finally` 复位 `saving`。

- [ ] **Step 2: 验证角色回填**

打开 `/profile` → 基本设置。

Expected: 角色选择框以标签形式显示当前角色（如「管理员」），不是空白或 `["管理员"]` 原始字符串；用户名不可编辑。

- [ ] **Step 3: 验证保存与顶栏同步**

改昵称为「测试昵称」→ 点「更新基本信息」。

Expected: 顶部成功提示；左侧卡片姓名与顶栏用户名立即变成「测试昵称」；刷新页面后仍是新昵称。

---

### Task 5: `password-setting.vue`（修改密码）

**Files:**

- Create: `apps/web-antd/src/views/profile/password-setting.vue`

**Interfaces:**

- Consumes: `changePasswordApi`
- Produces: 默认导出组件，无 props/emits。

- [ ] **Step 1: 创建组件**

要求：

- `useVbenForm`：`layout: 'horizontal'`、`commonConfig.labelWidth = 130`、`componentProps.class = 'w-full'`、`showDefaultActions: false`。
- 字段：`oldPassword` / `newPassword` / `confirmPassword`，均为 `InputPassword`，rules 与现有页面一致（原密码 required、新密码最少 6 位、确认密码 required）。
- submit：两次新密码不一致时 `message.warning($t('page.profile.passwordMismatch'))` 并返回；否则 `changePasswordApi({ newPassword, oldPassword })`，成功提示 `updatePasswordSuccess` 后 `formApi.reset()`。
- 按钮：`<Button type="primary" class="mt-4" :loading="saving" @click="handleSave">{{ $t('page.profile.savePassword') }}</Button>`。

- [ ] **Step 2: 验证**

切到「修改密码」。

Expected: 标签左置、字段为空；点击「更新密码」触发校验。

---

### Task 6: `security-setting.vue` 与 `notification-setting.vue`

**Files:**

- Create: `apps/web-antd/src/views/profile/security-setting.vue`
- Create: `apps/web-antd/src/views/profile/notification-setting.vue`

**Interfaces:**

- Consumes: `Switch` from `@vben-core/shadcn-ui`、`$t`
- Produces: 两个默认导出组件，无 props/emits。

- [ ] **Step 1: `security-setting.vue`**

模板（两个组件结构相同，只是条目不同）：

```vue
<script lang="ts" setup>
import { ref } from 'vue';

import { $t } from '@vben/locales';

import { Switch } from '@vben-core/shadcn-ui';

const items = ref([
  { fieldName: 'accountPassword', value: true },
  { fieldName: 'phone', value: false },
  { fieldName: 'question', value: false },
  { fieldName: 'mfa', value: false },
]);
</script>

<template>
  <div class="space-y-4">
    <div
      v-for="item in items"
      :key="item.fieldName"
      class="flex flex-row items-center justify-between rounded-lg border p-4"
    >
      <div class="space-y-0.5">
        <div class="text-base font-medium">
          {{ $t(`page.profile.security.${item.fieldName}.label`) }}
        </div>
        <p class="text-muted-foreground text-sm">
          {{ $t(`page.profile.security.${item.fieldName}.description`) }}
        </p>
      </div>
      <Switch v-model="item.value" />
    </div>
  </div>
</template>
```

- [ ] **Step 2: `notification-setting.vue`**

同上，`$t` key 换成 `page.profile.notice.${item.fieldName}.label|description`，条目：

```ts
const items = ref([
  { fieldName: 'accountPassword', value: true },
  { fieldName: 'systemMessage', value: true },
  { fieldName: 'todoTask', value: true },
]);
```

- [ ] **Step 3: 验证**

依次点开「安全设置」「新消息提醒」。

Expected: 每条一个带边框的行，左侧标题+说明，右侧开关可用（仅本地状态）；切换页签再回来状态重置为初始值，符合「不落库」。

---

### Task 7: 类型检查与整体验收

**Files:** 无（仅验证）

- [ ] **Step 1: 类型检查**

Run（在 `Vben.Web`）: `pnpm --filter @vben/web-antd typecheck`

Expected: 退出码 0，无新增 TS 错误。

- [ ] **Step 2: 浏览器逐页签验收**

打开 `http://localhost:5666/profile`：

- 无页面标题条；左卡片头像/昵称/用户名/分隔线/四个页签齐全，选中项主色填充。
- 右卡片随页签切换；基本设置表单标签宽 100px 左对齐。
- 保存资料、修改密码仍可用；顶栏昵称同步。
- 缩小窗口到 ~1100px：侧栏变窄但不换行，与参考页行为一致。

- [ ] **Step 3: 清理临时产物**

删除 `docs/superpowers` 以外的调试产物（本次无）；确认没有残留的临时截图或脚本。

- [ ] **Step 4: 提交（仅在用户确认后）**

```bash
git add apps/web-antd/package.json pnpm-lock.yaml \
  apps/web-antd/src/views/profile \
  apps/web-antd/src/locales/langs/zh-CN/page.json \
  apps/web-antd/src/locales/langs/en-US/page.json \
  docs/superpowers
git commit -m "feat(@vben/web-antd): 个人中心改为参考页布局并补充安全/消息设置页签"
```
