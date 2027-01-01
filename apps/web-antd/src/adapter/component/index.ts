/**
 * 通用表单与弹层组件适配器（仅注册本应用实际使用的组件）。
 */

import type {
  ButtonProps,
  CheckboxProps,
  DividerProps,
  InputNumberProps,
  InputProps,
  RadioGroupProps,
  SelectProps,
  TextAreaProps,
  TreeSelectProps,
} from 'ant-design-vue';
import type { RangePickerProps } from 'ant-design-vue/es/date-picker';

import type { Component } from 'vue';

import type { BaseFormComponentType, IconPickerProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { BaseDataProps, MultiBaseDataProps } from '#/components/basedata';

import { defineAsyncComponent, defineComponent, h, ref } from 'vue';

import { globalShareState, IconPicker } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { Modal, notification } from 'ant-design-vue';

const BaseData = defineAsyncComponent(
  () => import('#/components/basedata/BaseData.vue'),
);
const MultiBaseData = defineAsyncComponent(
  () => import('#/components/basedata/MultiBaseData.vue'),
);
const Button = defineAsyncComponent(() => import('ant-design-vue/es/button'));
const Checkbox = defineAsyncComponent(
  () => import('ant-design-vue/es/checkbox'),
);
const Divider = defineAsyncComponent(() => import('ant-design-vue/es/divider'));
const Input = defineAsyncComponent(() => import('ant-design-vue/es/input'));
const InputNumber = defineAsyncComponent(
  () => import('ant-design-vue/es/input-number'),
);
const InputPassword = defineAsyncComponent(() =>
  import('ant-design-vue/es/input').then((res) => res.InputPassword),
);
const RadioGroup = defineAsyncComponent(() =>
  import('ant-design-vue/es/radio').then((res) => res.RadioGroup),
);
const RangePicker = defineAsyncComponent(() =>
  import('ant-design-vue/es/date-picker').then((res) => res.RangePicker),
);
const Select = defineAsyncComponent(() => import('ant-design-vue/es/select'));
const Textarea = defineAsyncComponent(() =>
  import('ant-design-vue/es/input').then((res) => res.Textarea),
);
const TreeSelect = defineAsyncComponent(
  () => import('ant-design-vue/es/tree-select'),
);

const withDefaultPlaceholder = (
  component: Component,
  type: 'input' | 'select',
  componentProps: Recordable<any> = {},
) => {
  return defineComponent({
    name: component.name,
    inheritAttrs: false,
    setup: (props: any, { attrs, expose, slots }) => {
      const placeholder =
        props?.placeholder ||
        attrs?.placeholder ||
        $t(`ui.placeholder.${type}`);
      const innerRef = ref();
      expose(
        new Proxy(
          {},
          {
            get: (_target, key) => innerRef.value?.[key],
            has: (_target, key) => key in (innerRef.value || {}),
          },
        ),
      );
      return () =>
        h(
          component,
          { ...componentProps, placeholder, ...props, ...attrs, ref: innerRef },
          slots,
        );
    },
  });
};

export type ComponentType =
  | 'BaseData'
  | 'Checkbox'
  | 'DefaultButton'
  | 'Divider'
  | 'IconPicker'
  | 'Input'
  | 'InputNumber'
  | 'InputPassword'
  | 'MultiBaseData'
  | 'PrimaryButton'
  | 'RadioGroup'
  | 'RangePicker'
  | 'Select'
  | 'Textarea'
  | 'TreeSelect'
  | BaseFormComponentType;

export interface ComponentPropsMap {
  BaseData: BaseDataProps;
  Checkbox: CheckboxProps;
  DefaultButton: ButtonProps;
  Divider: DividerProps;
  IconPicker: IconPickerProps;
  Input: InputProps;
  InputNumber: InputNumberProps;
  InputPassword: InputProps;
  MultiBaseData: MultiBaseDataProps;
  PrimaryButton: ButtonProps;
  RadioGroup: RadioGroupProps;
  RangePicker: RangePickerProps;
  Select: SelectProps;
  Textarea: TextAreaProps;
  TreeSelect: TreeSelectProps;
}

async function initComponentAdapter() {
  const components: Partial<Record<ComponentType, Component>> = {
    BaseData: withDefaultPlaceholder(BaseData, 'select'),
    Checkbox,
    DefaultButton: (props, { attrs, slots }) =>
      h(Button, { ...props, attrs, type: 'default' }, slots),
    Divider,
    IconPicker: withDefaultPlaceholder(IconPicker, 'select', {
      iconSlot: 'addonAfter',
      inputComponent: Input,
      modelValueProp: 'value',
    }),
    Input: withDefaultPlaceholder(Input, 'input'),
    InputNumber: withDefaultPlaceholder(InputNumber, 'input', {
      style: { width: '100%' },
    }),
    InputPassword: withDefaultPlaceholder(InputPassword, 'input'),
    MultiBaseData: withDefaultPlaceholder(MultiBaseData, 'select'),
    PrimaryButton: (props, { attrs, slots }) =>
      h(Button, { ...props, attrs, type: 'primary' }, slots),
    RadioGroup,
    RangePicker,
    Select: withDefaultPlaceholder(Select, 'select'),
    Textarea: withDefaultPlaceholder(Textarea, 'input'),
    TreeSelect: withDefaultPlaceholder(TreeSelect, 'select'),
  };

  globalShareState.setComponents(components);

  globalShareState.defineMessage({
    copyPreferencesSuccess: (title, content) => {
      notification.success({
        description: content,
        message: title,
        placement: 'bottomRight',
      });
    },
    confirm: ({ title, content, okText, cancelText }) =>
      new Promise<boolean>((resolve) => {
        Modal.confirm({
          title,
          content,
          okText,
          cancelText,
          onOk: () => resolve(true),
          onCancel: () => resolve(false),
        });
      }),
  });
}

export { initComponentAdapter };
