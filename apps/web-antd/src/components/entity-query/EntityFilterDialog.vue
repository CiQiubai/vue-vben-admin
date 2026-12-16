<script lang="ts" setup>
import type { EntityFilterState } from './filter-expression';

import type { QuerySchema } from '#/api';

import { computed, ref, watch } from 'vue';

import { $t } from '@vben/locales';

import { Button, Modal, TabPane, Tabs } from 'ant-design-vue';

import BatchConditionEditor from './BatchConditionEditor.vue';
import ConditionRowsEditor from './ConditionRowsEditor.vue';
import FieldDisplaySetting from './FieldDisplaySetting.vue';
import FieldSortSetting from './FieldSortSetting.vue';
import {
  cloneFilterState,
  createDefaultFilterState,
} from './filter-expression';

defineOptions({ name: 'EntityQueryFilterDialog' });

const props = defineProps<{
  applied: EntityFilterState;
  open: boolean;
  schema?: QuerySchema;
}>();

const emit = defineEmits<{
  apply: [state: EntityFilterState];
  close: [];
}>();

const activeTab = ref('common');
const draft = ref<EntityFilterState>(createDefaultFilterState());

const title = computed(() =>
  props.schema?.title
    ? `${$t('page.entityQuery.dialogTitle')}-[${props.schema.title}]`
    : $t('page.entityQuery.dialogTitle'),
);

watch(
  () => props.open,
  (open) => {
    if (!open) {
      return;
    }

    draft.value = cloneFilterState(props.applied);
    activeTab.value = 'common';
  },
  { immediate: true },
);

function reset() {
  draft.value = createDefaultFilterState(props.schema);
  activeTab.value = 'common';
}

function submit() {
  emit('apply', cloneFilterState(draft.value));
}
</script>

<template>
  <Modal
    :footer="null"
    :mask-closable="false"
    :open="open"
    :title="title"
    :width="960"
    wrap-class-name="entity-filter-modal"
    @cancel="emit('close')"
  >
    <div v-if="schema" class="flex h-[540px] flex-col">
      <Tabs v-model:active-key="activeTab" class="min-h-0 flex-1" size="small">
        <TabPane key="common" :tab="$t('page.entityQuery.tabCommon')">
          <div class="h-[470px]">
            <ConditionRowsEditor
              v-model:rows="draft.rows"
              :entity="schema.entity"
              :fields="schema.fields"
            />
          </div>
        </TabPane>

        <TabPane key="batch" :tab="$t('page.entityQuery.tabBatch')">
          <div class="h-[470px]">
            <BatchConditionEditor
              v-model:batch="draft.batch"
              :entity="schema.entity"
              :fields="schema.fields"
            />
          </div>
        </TabPane>

        <TabPane key="display" :tab="$t('page.entityQuery.tabDisplay')">
          <div class="h-[470px]">
            <FieldDisplaySetting
              v-model:columns="draft.columns"
              :fields="schema.fields"
            />
          </div>
        </TabPane>

        <TabPane key="sort" :tab="$t('page.entityQuery.tabSort')">
          <div class="h-[470px]">
            <FieldSortSetting
              v-model:sorts="draft.sorts"
              :fields="schema.fields"
              :key-field="schema.keyField"
            />
          </div>
        </TabPane>
      </Tabs>

      <div class="flex items-center justify-end gap-2 border-t pt-3">
        <Button @click="emit('close')">
          {{ $t('page.entityQuery.cancel') }}
        </Button>
        <Button @click="reset">{{ $t('page.entityQuery.reset') }}</Button>
        <Button type="primary" @click="submit">
          {{ $t('page.entityQuery.query') }}
        </Button>
      </div>
    </div>
  </Modal>
</template>

<style scoped>
:deep(.ant-tabs-content-holder) {
  min-height: 0;
  overflow: hidden;
}
</style>
