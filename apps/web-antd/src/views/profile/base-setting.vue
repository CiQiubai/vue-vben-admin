<script lang="ts" setup>
import type { UserProfile } from '#/api';

import { onMounted, ref } from 'vue';

import { $t } from '@vben/locales';
import { useUserStore } from '@vben/stores';

import { Button, message, Spin } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { getProfileApi, updateProfileApi } from '#/api';

const userStore = useUserStore();

const loading = ref(true);
const saving = ref(false);

const [ProfileForm, formApi] = useVbenForm({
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
  layout: 'horizontal',
  schema: [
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
        disabled: true,
      },
      fieldName: 'userName',
      label: $t('page.profile.userName'),
    },
    {
      component: 'Select',
      componentProps: {
        disabled: true,
        mode: 'multiple',
        options: [],
      },
      fieldName: 'roles',
      label: $t('page.profile.roles'),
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
    formApi.updateSchema([
      {
        componentProps: {
          disabled: true,
          mode: 'multiple',
          options: profile.roles.map((role) => ({ label: role, value: role })),
        },
        fieldName: 'roles',
      },
    ]);
    await formApi.setValues({
      email: profile.email,
      nickName: profile.nickName,
      roles: profile.roles,
      userName: profile.userName,
    });
  } finally {
    loading.value = false;
  }
}

async function handleSave() {
  saving.value = true;
  try {
    await formApi.validateAndSubmit();
  } catch {
    // 接口错误提示由 errorMessageResponseInterceptor 统一处理
  } finally {
    saving.value = false;
  }
}

onMounted(loadProfile);
</script>

<template>
  <div>
    <Spin :spinning="loading">
      <ProfileForm />
    </Spin>
    <Button
      type="primary"
      class="mt-4"
      :disabled="loading"
      :loading="saving"
      @click="handleSave"
    >
      {{ $t('page.profile.saveProfile') }}
    </Button>
  </div>
</template>
