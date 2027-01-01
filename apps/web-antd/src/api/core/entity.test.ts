import { describe, expect, it } from 'vitest';

import { basedataLabels, normalizeIds } from './entity';

describe('entity multi-basedata helpers', () => {
  it('normalizes string ids and basedata reference objects without duplicates', () => {
    expect(
      normalizeIds([
        { id: '1', name: 'Administrator' },
        '2',
        { id: '1', name: 'Duplicate' },
      ]),
    ).toEqual(['1', '2']);
  });

  it('extracts localized and fallback labels from multi-basedata items', () => {
    expect(
      basedataLabels(
        [
          { expression: '*', id: '1', name: { 'zh-CN': '全部权限' } },
          { expression: 'entity:user:query', id: '2' },
        ],
        'name',
        'expression',
      ),
    ).toEqual(['全部权限', 'entity:user:query']);
  });
});
