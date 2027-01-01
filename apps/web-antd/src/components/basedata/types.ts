import type { QueryFilter, QueryRow, QuerySort } from '#/api';

export interface BaseDataFormatContext {
  codeField?: string;
  labelField: string;
  valueField: string;
}

export type BaseDataDisplayFormat =
  | 'code-name'
  | 'name'
  | ((row: QueryRow, context: BaseDataFormatContext) => string);

export interface BaseDataCommonProps {
  /** 是否允许一键清空，默认 true */
  allowClear?: boolean;
  /** 编码字段名，用于 code-name 格式显示与下拉副列展示 */
  codeField?: string;
  /** 禁用态 */
  disabled?: boolean;
  /** 显示格式：仅名称、编码+名称或自定义格式化函数 */
  displayFormat?: BaseDataDisplayFormat;
  /** 下拉候选行展示的字段列表 */
  dropdownColumns?: string[];
  /** 下拉模糊搜索每页条数，默认 10 */
  dropdownPageSize?: number;
  /** 目标基础资料实体键 */
  entity: string;
  /** 附加固定/联动过滤条件，始终对下拉和 F7 弹窗生效 */
  filters?: QueryFilter[];
  /** 名称显示字段 */
  labelField?: string;
  /** 自定义 F7 弹窗标题 */
  modalTitle?: string;
  /** 自定义 F7 弹窗宽度，默认 960 */
  modalWidth?: number | string;
  /** F7 弹窗列表每页条数 */
  pageSize?: number;
  /** 占位提示 */
  placeholder?: string;
  /** 只读态 */
  readonly?: boolean;
  /** 模糊搜索防抖毫秒数，默认 250 */
  searchDebounceMs?: number;
  /** 控件尺寸 */
  size?: 'large' | 'middle' | 'small';
  /** 默认排序 */
  sorts?: QuerySort[];
  /** 主键/值字段名，默认取 schema.keyField 或 id */
  valueField?: string;
}

export interface BaseDataProps extends BaseDataCommonProps {
  value?: string;
}

export interface MultiBaseDataProps extends BaseDataCommonProps {
  /** 最多可选条数 */
  maxCount?: number;
  /** 超出该数量后折叠为 +N 标签并支持气泡查看 */
  maxTagCount?: number;
  value?: string[];
}
