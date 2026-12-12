<script lang="ts" setup>
import type { RoleQueryConfig } from '#/api';

import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import {
  Button,
  Card,
  Checkbox,
  message,
  Select,
  Spin,
  Switch,
  Table,
  Tag,
} from 'ant-design-vue';

import {
  getAllRolesApi,
  getRoleQueryConfigApi,
  saveRoleQueryConfigApi,
} from '#/api';

defineOptions({ name: 'SystemQueryConfigRole' });

const roles = ref<{ id: number | string; name: string }[]>([]);
const roleId = ref<number>();
const config = ref<RoleQueryConfig>();
const loading = ref(false);
const saving = ref(false);

const roleOptions = computed(() =>
  roles.value.map((role) => ({ label: role.name, value: Number(role.id) })),
);

const columns = computed(() => [
  { key: 'label', title: $t('page.system.queryConfig.entityName') },
  {
    key: 'visible',
    title: $t('page.system.queryConfig.entityVisible'),
    width: 120,
  },
]);

onMounted(async () => {
  roles.value = await getAllRolesApi();
  if (roles.value.length > 0) {
    roleId.value = Number(roles.value[0]?.id);
  }
  await loadConfig();
});

async function loadConfig() {
  if (roleId.value === undefined) {
    config.value = undefined;
    return;
  }

  loading.value = true;
  try {
    config.value = await getRoleQueryConfigApi(roleId.value);
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (roleId.value === undefined || !config.value) {
    return;
  }

  saving.value = true;
  try {
    await saveRoleQueryConfigApi(roleId.value, {
      entities: config.value.entities.map((entity) => ({
        entityKey: entity.entityKey,
        fields: entity.fields.map((field) => ({
          key: field.key,
          visible: field.visible,
        })),
        visible: entity.visible,
      })),
    });
    message.success($t('page.system.queryConfig.roleSaveSuccess'));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Page :title="$t('page.system.queryConfig.roleConfig')">
    <Card>
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap items-center gap-3">
          <span class="text-muted-foreground text-sm">
            {{ $t('page.system.queryConfig.role') }}
          </span>
          <Select
            v-model:value="roleId"
            :options="roleOptions"
            class="w-64"
            :placeholder="$t('page.system.queryConfig.selectRole')"
            @change="loadConfig"
          />
          <span class="text-muted-foreground text-xs">
            {{ $t('page.system.queryConfig.roleConfigHint') }}
          </span>
        </div>

        <Spin :spinning="loading">
          <Table
            v-if="config"
            :columns="columns"
            :data-source="config.entities"
            :pagination="false"
            row-key="entityKey"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'label'">
                <div class="flex flex-col">
                  <span class="font-medium">{{ record.label }}</span>
                  <span class="text-muted-foreground text-xs">
                    {{ record.entityKey }} ·
                    {{
                      $t('page.system.queryConfig.fieldCountValue', [
                        String(record.fields.length),
                      ])
                    }}
                  </span>
                </div>
              </template>
              <template v-else-if="column.key === 'visible'">
                <Switch v-model:checked="record.visible" size="small" />
              </template>
            </template>

            <template #expandedRowRender="{ record }">
              <div class="flex flex-wrap gap-x-6 gap-y-3 py-2">
                <Checkbox
                  v-for="field in record.fields"
                  :key="field.key"
                  v-model:checked="field.visible"
                >
                  <span class="mr-1">{{ field.label }}</span>
                  <span class="text-muted-foreground text-xs">
                    {{ field.key }}
                  </span>
                  <Tag v-if="field.isKey" class="ml-1" color="processing">
                    {{ $t('page.system.queryConfig.primaryKey') }}
                  </Tag>
                </Checkbox>
                <span
                  v-if="record.fields.length === 0"
                  class="text-muted-foreground text-sm"
                >
                  {{ $t('page.system.queryConfig.noFields') }}
                </span>
              </div>
            </template>
          </Table>
          <div v-else class="text-muted-foreground py-6 text-center text-sm">
            {{ $t('page.system.queryConfig.selectRole') }}
          </div>
        </Spin>

        <div class="flex justify-end">
          <Button
            :disabled="!config"
            :loading="saving"
            type="primary"
            @click="save"
          >
            {{ $t('page.system.save') }}
          </Button>
        </div>
      </div>
    </Card>
  </Page>
</template>
