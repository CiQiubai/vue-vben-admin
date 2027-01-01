<script lang="ts" setup>
import { $t } from '@vben/locales';

import { deletePermissionApi } from '#/api';

import SystemEntityList from '../shared/SystemEntityList.vue';

defineOptions({ name: 'SystemPermissionList' });
</script>

<template>
  <SystemEntityList
    :create-title="$t('page.system.permission.createTitle')"
    :delete-api="deletePermissionApi"
    delete-confirm-key="page.system.permission.deleteConfirm"
    delete-success-key="page.system.permission.deleteSuccess"
    entity="permission"
    label-field="name"
    route-prefix="/system/permission"
    :title="$t('page.system.permission.list')"
  />
</template>
