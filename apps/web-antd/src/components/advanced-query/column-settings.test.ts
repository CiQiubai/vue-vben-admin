import type { ColumnSetting } from './filter-expression';

import { describe, expect, it } from 'vitest';

import {
  setAllColumnsFixed,
  setAllColumnsVisible,
  summarizeColumnSettings,
} from './column-settings';

function columns(...settings: Partial<ColumnSetting>[]): ColumnSetting[] {
  return settings.map((setting) => ({
    align: null,
    fixed: null,
    key: 'field',
    visible: false,
    ...setting,
  }));
}

describe('columnSettings', () => {
  it('reports all columns when every column is visible and frozen', () => {
    expect(
      summarizeColumnSettings(
        columns(
          { fixed: 'left', key: 'a', visible: true },
          { fixed: 'left', key: 'b', visible: true },
        ),
      ),
    ).toEqual({
      allFixed: true,
      allVisible: true,
      someFixed: false,
      someVisible: false,
    });
  });

  it('reports partial state for mixed columns', () => {
    expect(
      summarizeColumnSettings(
        columns(
          { fixed: 'left', key: 'a', visible: true },
          { key: 'b', visible: false },
        ),
      ),
    ).toEqual({
      allFixed: false,
      allVisible: false,
      someFixed: true,
      someVisible: true,
    });
  });

  it('reports nothing selected when all columns are hidden and unfrozen', () => {
    expect(
      summarizeColumnSettings(columns({ key: 'a' }, { key: 'b' })),
    ).toEqual({
      allFixed: false,
      allVisible: false,
      someFixed: false,
      someVisible: false,
    });
  });

  it('reports nothing selected for an empty list', () => {
    expect(summarizeColumnSettings([])).toEqual({
      allFixed: false,
      allVisible: false,
      someFixed: false,
      someVisible: false,
    });
  });

  it('sets every column visible or hidden', () => {
    const settings = columns({ key: 'a' }, { key: 'b', visible: true });

    setAllColumnsVisible(settings, true);
    expect(settings.map((column) => column.visible)).toEqual([true, true]);

    setAllColumnsVisible(settings, false);
    expect(settings.map((column) => column.visible)).toEqual([false, false]);
  });

  it('freezes every column to the left or clears the freeze', () => {
    const settings = columns({ fixed: 'right', key: 'a' }, { key: 'b' });

    setAllColumnsFixed(settings, true);
    expect(settings.map((column) => column.fixed)).toEqual(['left', 'left']);

    setAllColumnsFixed(settings, false);
    expect(settings.map((column) => column.fixed)).toEqual([null, null]);
  });
});
