import type { ColumnSetting } from './filter-expression';

/** 批量勾选表头需要的汇总状态。 */
export interface ColumnSettingSummary {
  allFixed: boolean;
  allVisible: boolean;
  someFixed: boolean;
  someVisible: boolean;
}

/**
 * 汇总所有列的全选/半选状态。
 * 列表为空时既不勾选也不半选。
 */
export function summarizeColumnSettings(
  columns: ColumnSetting[],
): ColumnSettingSummary {
  const allVisible =
    columns.length > 0 && columns.every((column) => column.visible);
  const allFixed =
    columns.length > 0 && columns.every((column) => column.fixed);

  return {
    allFixed,
    allVisible,
    someFixed: !allFixed && columns.some((column) => column.fixed),
    someVisible: !allVisible && columns.some((column) => column.visible),
  };
}

/** 批量显示或隐藏所有列。 */
export function setAllColumnsVisible(
  columns: ColumnSetting[],
  visible: boolean,
) {
  for (const column of columns) {
    column.visible = visible;
  }
}

/** 批量冻结（左固定）或取消冻结所有列。 */
export function setAllColumnsFixed(columns: ColumnSetting[], fixed: boolean) {
  for (const column of columns) {
    column.fixed = fixed ? 'left' : null;
  }
}
