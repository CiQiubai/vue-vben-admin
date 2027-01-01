<script lang="ts" setup>
import { $t } from '@vben/locales';

import { deleteUserApi } from '#/api';

import SystemEntityList from '../shared/SystemEntityList.vue';

defineOptions({ name: 'SystemUserList' });
</script>

<template>
  <SystemEntityList
    :create-title="$t('page.system.user.createTitle')"
    :delete-api="deleteUserApi"
    delete-confirm-key="page.system.user.deleteConfirm"
    delete-success-key="page.system.user.deleteSuccess"
    entity="user"
    label-field="userName"
    route-prefix="/system/user"
    :title="$t('page.system.user.list')"
  />
</template>
