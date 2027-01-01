<script lang="ts" setup>
import { $t } from '@vben/locales';

import { deleteRoleApi } from '#/api';

import SystemEntityList from '../shared/SystemEntityList.vue';

defineOptions({ name: 'SystemRoleList' });
</script>

<template>
  <SystemEntityList
    :create-title="$t('page.system.role.createTitle')"
    :delete-api="deleteRoleApi"
    delete-confirm-key="page.system.role.deleteConfirm"
    delete-success-key="page.system.role.deleteSuccess"
    entity="role"
    label-field="name"
    route-prefix="/system/role"
    :title="$t('page.system.role.list')"
  />
</template>
