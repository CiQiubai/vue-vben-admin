<script lang="ts" setup>
import type { UserProfile } from '#/api';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';
import { useUserStore } from '@vben/stores';

import { Button, Card, message, Spin, Tag } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { changePasswordApi, getProfileApi, updateProfileApi } from '#/api';

defineOptions({ name: 'Profile' });

const userStore = useUserStore();

const loading = ref(true);
const savingProfile = ref(false);
const savingPassword = ref(false);
const roles = ref<string[]>([]);

const [ProfileForm, profileFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    const profile = await updateProfileApi({
      email: values.email,
      nickName: values.nickName,
    });
    syncUserInfo(profile);
    message.success($t('page.profile.updateProfileSuccess'));
  },
  layout: 'vertical',
  schema: [
    {
      component: 'Input',
      componentProps: {
        disabled: true,
      },
      fieldName: 'userName',
      label: $t('page.profile.userName'),
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.profile.nickNamePlaceholder'),
      },
      fieldName: 'nickName',
      label: $t('page.profile.nickName'),
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: $t('page.profile.emailPlaceholder'),
      },
      fieldName: 'email',
      label: $t('page.profile.email'),
      rules: z
        .string()
        .min(1, { message: $t('page.profile.emailPlaceholder') })
        .email($t('page.profile.emailInvalid')),
    },
  ],
  showDefaultActions: false,
});

const [PasswordForm, passwordFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      message.warning($t('page.profile.passwordMismatch'));
      return;
    }

    await changePasswordApi({
      newPassword: values.newPassword,
      oldPassword: values.oldPassword,
    });
    message.success($t('page.profile.updatePasswordSuccess'));
    await passwordFormApi.reset();
  },
  layout: 'vertical',
  schema: [
    {
      component: 'InputPassword',
      componentProps: {
        placeholder: $t('page.profile.oldPasswordPlaceholder'),
      },
      fieldName: 'oldPassword',
      label: $t('page.profile.oldPassword'),
      rules: 'required',
    },
    {
      component: 'InputPassword',
      componentProps: {
        placeholder: $t('page.profile.newPasswordPlaceholder'),
      },
      fieldName: 'newPassword',
      label: $t('page.profile.newPassword'),
      rules: z.string().min(6, {
        message: $t('page.profile.passwordLengthTip'),
      }),
    },
    {
      component: 'InputPassword',
      componentProps: {
        placeholder: $t('page.profile.confirmPasswordPlaceholder'),
      },
      fieldName: 'confirmPassword',
      label: $t('page.profile.confirmPassword'),
      rules: 'required',
    },
  ],
  showDefaultActions: false,
});

/**
 * 昵称改动不会回写已签发的 JWT claim，因此用接口返回值直接刷新 store，顶栏立即生效。
 */
function syncUserInfo(profile: UserProfile) {
  const current = userStore.userInfo;
  if (!current) {
    return;
  }

  userStore.setUserInfo({
    ...current,
    email: profile.email ?? '',
    realName: profile.nickName || profile.userName,
  });
}

async function loadProfile() {
  loading.value = true;
  try {
    const profile = await getProfileApi();
    roles.value = profile.roles;
    await profileFormApi.setValues({
      email: profile.email,
      nickName: profile.nickName,
      userName: profile.userName,
    });
  } finally {
    loading.value = false;
  }
}

async function handleSaveProfile() {
  savingProfile.value = true;
  try {
    await profileFormApi.validateAndSubmit();
  } catch {
    // 接口错误提示由 errorMessageResponseInterceptor 统一处理
  } finally {
    savingProfile.value = false;
  }
}

async function handleSavePassword() {
  savingPassword.value = true;
  try {
    await passwordFormApi.validateAndSubmit();
  } catch {
    // 接口错误提示由 errorMessageResponseInterceptor 统一处理
  } finally {
    savingPassword.value = false;
  }
}

onMounted(loadProfile);
</script>

<template>
  <Page :title="$t('page.profile.title')">
    <div class="grid gap-4 lg:grid-cols-2">
      <Card :title="$t('page.profile.basic')">
        <p class="text-muted-foreground mb-4 text-sm">
          {{ $t('page.profile.basicTip') }}
        </p>
        <Spin :spinning="loading">
          <ProfileForm />
        </Spin>
        <div class="mt-4 flex items-center gap-3">
          <Button
            type="primary"
            :disabled="loading"
            :loading="savingProfile"
            @click="handleSaveProfile"
          >
            {{ $t('page.profile.saveProfile') }}
          </Button>
          <Tag v-for="role in roles" :key="role" color="blue">
            {{ role }}
          </Tag>
        </div>
      </Card>
      <Card :title="$t('page.profile.password')">
        <p class="text-muted-foreground mb-4 text-sm">
          {{ $t('page.profile.passwordTip') }}
        </p>
        <PasswordForm />
        <div class="mt-4">
          <Button
            type="primary"
            :loading="savingPassword"
            @click="handleSavePassword"
          >
            {{ $t('page.profile.savePassword') }}
          </Button>
        </div>
      </Card>
    </div>
  </Page>
</template>
