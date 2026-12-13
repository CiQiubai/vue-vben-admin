import { describe, expect, it } from 'vitest';

import { createPermissionFormSchema } from './permission-schema';

describe('createPermissionFormSchema', () => {
  it('edits name and description directly in the current language', () => {
    const schema = createPermissionFormSchema('create');
    const fieldNames = schema.map((item) => item.fieldName);

    expect(fieldNames).toEqual(['name', 'expression', 'description']);
    expect(
      schema.some(
        (item) =>
          ('type' in item && item.type === 'array') || 'children' in item,
      ),
    ).toBe(false);
  });
});
