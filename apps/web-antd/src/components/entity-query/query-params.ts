import type {
  QueryField,
  QueryFilter,
  QueryOperatorName,
  QueryParams,
  QuerySort,
} from '#/api';

type FormValues = Record<string, any>;

const VALUE_OPERATORS = new Set<QueryOperatorName>([
  'between',
  'contains',
  'endsWith',
  'equals',
  'greaterThan',
  'greaterThanOrEqual',
  'in',
  'lessThan',
  'lessThanOrEqual',
  'notBetween',
  'notContains',
  'notEndsWith',
  'notEquals',
  'notIn',
  'notStartsWith',
  'startsWith',
]);

export function operatorNeedsValue(operator: QueryOperatorName) {
  return VALUE_OPERATORS.has(operator);
}

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

function isEmpty(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.every((item) => isBlank(item));
  }

  return isBlank(value);
}

export function toIsoString(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  const withToISO = value as { toISOString?: () => string };
  if (typeof withToISO.toISOString === 'function') {
    return withToISO.toISOString();
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return '';
}

export function buildQuickFilters(
  fields: QueryField[],
  values: FormValues,
): QueryFilter[] {
  const filters: QueryFilter[] = [];

  for (const field of fields) {
    if (!field.quickFilter) {
      continue;
    }

    const value = values?.[field.key];
    if (isEmpty(value)) {
      continue;
    }

    if (field.type === 'reference' || field.reference) {
      filters.push(
        Array.isArray(value)
          ? { field: field.key, operator: 'in', value }
          : { field: field.key, operator: 'equals', value },
      );
      continue;
    }

    switch (field.type) {
      case 'date':
      case 'dateTime': {
        if (Array.isArray(value) && value.length === 2) {
          filters.push({
            field: field.key,
            operator: 'between',
            value: [toIsoString(value[0]), toIsoString(value[1])],
          });
        } else {
          filters.push({
            field: field.key,
            operator: 'equals',
            value: toIsoString(value),
          });
        }
        break;
      }
      case 'boolean':
      case 'number': {
        filters.push({ field: field.key, operator: 'equals', value });
        break;
      }
      default: {
        filters.push({
          field: field.key,
          operator: 'contains',
          value: String(value),
        });
      }
    }
  }

  return filters;
}

export function normalizeSort(sort: unknown): QuerySort[] {
  if (!sort) {
    return [];
  }

  const items = Array.isArray(sort) ? sort : [sort];
  return items
    .map((item: any) => {
      const field = item?.field ?? item?.property;
      const order = item?.order;
      if (!field || (order !== 'asc' && order !== 'desc')) {
        return null;
      }

      return {
        field: String(field),
        desc: order === 'desc',
      } satisfies QuerySort;
    })
    .filter((item): item is QuerySort => item !== null);
}

export function mergeFilters(...groups: QueryFilter[][]): QueryFilter[] {
  return groups
    .flat()
    .filter(
      (filter) =>
        Boolean(filter.field && filter.operator) &&
        (!operatorNeedsValue(filter.operator) || !isEmpty(filter.value)),
    )
    .map(({ field, operator, value }) => ({ field, operator, value }));
}

export function toQueryParams(options: {
  columns?: string[];
  filters?: QueryFilter[];
  keyword?: string;
  page?: number;
  pageSize?: number;
  quickFilters?: QueryFilter[];
  sorts?: QuerySort[];
}): QueryParams {
  const params: QueryParams = {
    page: options.page ?? 1,
    pageSize: options.pageSize ?? 20,
  };

  const keyword = options.keyword?.trim();
  if (keyword) {
    params.keyword = keyword;
  }

  const filters = mergeFilters(
    options.quickFilters ?? [],
    options.filters ?? [],
  );
  if (filters.length > 0) {
    params.filters = filters;
  }

  if (options.sorts && options.sorts.length > 0) {
    params.sorts = options.sorts;
  }

  if (options.columns && options.columns.length > 0) {
    const columns = [
      ...new Set(options.columns.map((item) => item.trim()).filter(Boolean)),
    ];
    if (columns.length > 0) {
      params.columns = columns;
    }
  }

  return params;
}

export function resolveDefaultColumns(schema: {
  defaultColumns: string[];
  fields: QueryField[];
}) {
  const visible = new Set(schema.fields.map((field) => field.key));
  return schema.defaultColumns.filter((key) => visible.has(key));
}
