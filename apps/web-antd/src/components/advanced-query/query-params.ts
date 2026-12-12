import type {
  QueryField,
  QueryFilter,
  QueryFilterGroup,
  QueryLogic,
  QueryOperatorName,
  QueryParams,
  QuerySort,
} from '#/api';

type FormValues = Record<string, any>;

/** 过滤分组最大嵌套层数，与后端限制保持一致。 */
export const MAX_FILTER_GROUP_DEPTH = 8;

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

/** 该操作符是否需要填写值。 */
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

/** dayjs / Date / 字符串统一转 ISO 字符串。 */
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

/** 把快捷筛选表单值转换成查询条件。 */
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
      case 'enum':
      case 'reference': {
        filters.push(
          Array.isArray(value)
            ? { field: field.key, operator: 'in', value }
            : { field: field.key, operator: 'equals', value },
        );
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

/** vxe 的 sort 参数可能是对象、数组或空值。 */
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

/** 合并多组过滤条件，去掉没有值的条件，并只保留协议字段。 */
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

/** 归一化过滤分组：去掉无值条件与空分组，非法逻辑回退为 and。 */
export function normalizeFilterGroup(
  group?: null | QueryFilterGroup,
): QueryFilterGroup | undefined {
  if (!group) {
    return undefined;
  }

  const filters = mergeFilters(group.filters ?? []);
  const groups = (group.groups ?? [])
    .map((child) => normalizeFilterGroup(child))
    .filter((child): child is QueryFilterGroup => child !== undefined);

  if (filters.length === 0 && groups.length === 0) {
    return undefined;
  }

  return {
    filters,
    groups,
    logic: group.logic === 'or' ? 'or' : 'and',
  };
}

/** 按指定逻辑合并多个分组，忽略空分组。 */
export function combineFilterGroups(
  logic: QueryLogic,
  groups: (null | QueryFilterGroup | undefined)[],
): QueryFilterGroup | undefined {
  const normalized = groups
    .map((group) => normalizeFilterGroup(group))
    .filter((group): group is QueryFilterGroup => group !== undefined);

  if (normalized.length === 0) {
    return undefined;
  }

  if (normalized.length === 1) {
    return normalized[0];
  }

  return { groups: normalized, logic };
}

/** 组装最终请求参数。 */
export function toQueryParams(options: {
  advancedFilter?: QueryFilterGroup;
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

  const filter = combineFilterGroups('and', [
    { filters: options.quickFilters ?? [], logic: 'and' },
    options.advancedFilter,
  ]);
  if (filter) {
    params.filter = filter;
  }

  if (options.sorts && options.sorts.length > 0) {
    params.sorts = options.sorts;
  }

  return params;
}

/** 取字段在 schema 中的定义。 */
export function findField(fields: QueryField[], key: string) {
  return fields.find((field) => field.key === key);
}

/** 默认列定义（不含主键时补上）。 */
export function resolveDefaultColumns(schema: {
  defaultColumns: string[];
  fields: QueryField[];
  keyField: string;
}) {
  const visible = new Set(schema.fields.map((field) => field.key));
  const columns = schema.defaultColumns.filter((key) => visible.has(key));
  if (!columns.includes(schema.keyField)) {
    columns.unshift(schema.keyField);
  }

  return columns;
}
