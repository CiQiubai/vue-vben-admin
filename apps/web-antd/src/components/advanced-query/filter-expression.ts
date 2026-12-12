import type {
  QueryField,
  QueryFieldOption,
  QueryFilter,
  QueryFilterGroup,
  QueryLogic,
  QueryOperatorName,
  QuerySchema,
  QuerySort,
} from '#/api';

import {
  mergeFilters,
  normalizeFilterGroup,
  operatorNeedsValue,
  resolveDefaultColumns,
} from './query-params';

/** 后端最多接受 3 个排序字段。 */
export const MAX_SORT_FIELDS = 3;

/** 列/行组合最多配置的字段数，与弹窗宽度匹配。 */
export const MAX_BATCH_FIELDS = 5;

/** 通用条件的一行草稿。 */
export interface ConditionRow {
  field?: string;
  id: string;
  /** 行首左括号数量。 */
  leftParen: number;
  logic: QueryLogic;
  operator?: QueryOperatorName;
  options?: QueryFieldOption[];
  /** 行尾右括号数量。 */
  rightParen: number;
  value?: any;
}

/** 列/行组合条件草稿。 */
export interface BatchDraft {
  /** 字段之间的连接符，长度 = fields.length - 1。 */
  connectors: QueryLogic[];
  fields: string[];
  mode: 'column' | 'row';
  /** 每行与 fields 对齐的值。 */
  rows: any[][];
}

/** 字段显示设置。 */
export interface ColumnSetting {
  align: 'center' | 'left' | 'right' | null;
  fixed: 'left' | 'right' | null;
  key: string;
  visible: boolean;
}

/** 字段排序设置。 */
export interface SortSetting {
  desc: boolean;
  field: string;
}

/** 弹窗一次性提交的四类状态。 */
export interface AdvancedFilterState {
  batch: BatchDraft;
  columns: ColumnSetting[];
  rows: ConditionRow[];
  sorts: SortSetting[];
}

let rowSequence = 0;

export function createConditionRow(
  overrides: Partial<ConditionRow> = {},
): ConditionRow {
  return {
    id: `condition-row-${++rowSequence}`,
    leftParen: 0,
    logic: 'and',
    rightParen: 0,
    ...overrides,
  };
}

export function createBatchDraft(fields: QueryField[] = []): BatchDraft {
  const keys = fields.slice(0, 2).map((field) => field.key);
  return {
    connectors: Array.from(
      { length: Math.max(keys.length - 1, 0) },
      () => 'and',
    ),
    fields: keys,
    mode: 'column',
    rows: [],
  };
}

/** 依据 schema 生成默认列设置：默认列可见，其余隐藏。 */
export function createColumnSettings(schema: QuerySchema): ColumnSetting[] {
  const defaults = new Set(resolveDefaultColumns(schema));
  const candidates = schema.fields.filter(
    (field) => field.key !== schema.keyField,
  );
  const order = new Map(
    resolveDefaultColumns(schema).map((key, index) => [key, index] as const),
  );

  return candidates
    .toSorted(
      (left, right) =>
        (order.get(left.key) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(right.key) ?? Number.MAX_SAFE_INTEGER),
    )
    .map((field) => ({
      align: null,
      fixed: null,
      key: field.key,
      visible: defaults.has(field.key),
    }));
}

/** 依据 schema 生成默认排序设置，主键字段不作为可配置排序项。 */
export function createSortSettings(schema: QuerySchema): SortSetting[] {
  return (schema.defaultSort ?? [])
    .filter((sort: QuerySort) => sort.field !== schema.keyField)
    .slice(0, MAX_SORT_FIELDS)
    .map((sort: QuerySort) => ({ desc: sort.desc, field: sort.field }));
}

export function createDefaultFilterState(
  schema?: QuerySchema,
): AdvancedFilterState {
  if (!schema) {
    return {
      batch: createBatchDraft(),
      columns: [],
      rows: [],
      sorts: [],
    };
  }

  return {
    batch: createBatchDraft(schema.fields.filter((field) => field.filterable)),
    columns: createColumnSettings(schema),
    rows: [],
    sorts: createSortSettings(schema),
  };
}

/** 深拷贝弹窗状态，避免编辑草稿影响已应用的结果。 */
export function cloneFilterState(
  state: AdvancedFilterState,
): AdvancedFilterState {
  return {
    batch: {
      connectors: [...state.batch.connectors],
      fields: [...state.batch.fields],
      mode: state.batch.mode,
      rows: state.batch.rows.map((row) => [...row]),
    },
    columns: state.columns.map((column) => ({ ...column })),
    rows: state.rows.map((row) => ({
      ...row,
      options: row.options ? [...row.options] : undefined,
      value: Array.isArray(row.value) ? [...row.value] : row.value,
    })),
    sorts: state.sorts.map((sort) => ({ ...sort })),
  };
}

function buildConditionFilter(row: ConditionRow): QueryFilter | undefined {
  if (!row.field || !row.operator) {
    return undefined;
  }

  return mergeFilters([
    { field: row.field, operator: row.operator, value: row.value },
  ])[0];
}

function defaultOperatorOf(field?: QueryField): QueryOperatorName {
  const operators = field?.operators ?? [];
  if (operators.includes('equals')) {
    return 'equals';
  }

  return operators.find((operator) => operatorNeedsValue(operator)) ?? 'equals';
}

function buildEqualsFilter(
  fieldKey: string,
  value: unknown,
  fields: QueryField[],
): QueryFilter | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const field = fields.find((item) => item.key === fieldKey);
  return {
    field: fieldKey,
    operator: defaultOperatorOf(field),
    value,
  };
}

type Token =
  | { type: 'close' }
  | { type: 'condition'; filter: QueryFilter }
  | { type: 'logic'; value: QueryLogic }
  | { type: 'open' };

type AstNode =
  | { children: AstNode[]; logic: QueryLogic; type: 'group' }
  | { filter: QueryFilter; type: 'condition' };

interface ParserState {
  index: number;
  tokens: Token[];
}

function combineNodes(logic: QueryLogic, nodes: AstNode[]): AstNode {
  const first = nodes[0];
  if (nodes.length === 1 && first) {
    return first;
  }

  const children = nodes.flatMap((node) =>
    node.type === 'group' && node.logic === logic ? node.children : [node],
  );

  return { children, logic, type: 'group' };
}

function parseOr(state: ParserState): AstNode | undefined {
  const nodes: AstNode[] = [];
  const first = parseAnd(state);
  if (first) {
    nodes.push(first);
  }

  while (isLogic(state, 'or')) {
    state.index += 1;
    const next = parseAnd(state);
    if (!next) {
      break;
    }
    nodes.push(next);
  }

  return nodes.length > 0 ? combineNodes('or', nodes) : undefined;
}

function parseAnd(state: ParserState): AstNode | undefined {
  const nodes: AstNode[] = [];
  const first = parsePrimary(state);
  if (first) {
    nodes.push(first);
  }

  while (isLogic(state, 'and')) {
    state.index += 1;
    const next = parsePrimary(state);
    if (!next) {
      break;
    }
    nodes.push(next);
  }

  return nodes.length > 0 ? combineNodes('and', nodes) : undefined;
}

function parsePrimary(state: ParserState): AstNode | undefined {
  const token = state.tokens[state.index];
  if (!token) {
    return undefined;
  }

  if (token.type === 'open') {
    state.index += 1;
    const inner = parseOr(state);
    if (state.tokens[state.index]?.type === 'close') {
      state.index += 1;
    }
    return inner;
  }

  if (token.type === 'condition') {
    state.index += 1;
    return { filter: token.filter, type: 'condition' };
  }

  return undefined;
}

function isLogic(state: ParserState, logic: QueryLogic) {
  const token = state.tokens[state.index];
  return token?.type === 'logic' && token.value === logic;
}

function astToGroup(node: AstNode): QueryFilterGroup | undefined {
  if (node.type === 'condition') {
    return normalizeFilterGroup({ filters: [node.filter], logic: 'and' });
  }

  const filters: QueryFilter[] = [];
  const groups: QueryFilterGroup[] = [];

  for (const child of node.children) {
    if (child.type === 'condition') {
      filters.push(child.filter);
      continue;
    }

    const childGroup = astToGroup(child);
    if (!childGroup) {
      continue;
    }

    // 同逻辑的子分组可以安全合并，保持结构紧凑。
    if ((childGroup.logic ?? 'and') === node.logic) {
      filters.push(...(childGroup.filters ?? []));
      groups.push(...(childGroup.groups ?? []));
    } else {
      groups.push(childGroup);
    }
  }

  return normalizeFilterGroup({ filters, groups, logic: node.logic });
}

function buildTokens(rows: ConditionRow[]): Token[] {
  const complete = rows
    .map((row) => ({ filter: buildConditionFilter(row), row }))
    .filter((entry): entry is { filter: QueryFilter; row: ConditionRow } =>
      Boolean(entry.filter),
    );

  const tokens: Token[] = [];
  complete.forEach((entry, index) => {
    for (let i = 0; i < Math.max(0, entry.row.leftParen); i += 1) {
      tokens.push({ type: 'open' });
    }
    tokens.push({ type: 'condition', filter: entry.filter });
    for (let i = 0; i < Math.max(0, entry.row.rightParen); i += 1) {
      tokens.push({ type: 'close' });
    }
    if (index < complete.length - 1) {
      tokens.push({ type: 'logic', value: entry.row.logic });
    }
  });

  return tokens;
}

/** 丢弃多余的右括号，并在末尾补齐缺失的右括号，保证条件不被解析吞掉。 */
function sanitizeTokens(tokens: Token[]): Token[] {
  let depth = 0;
  const result: Token[] = [];

  for (const token of tokens) {
    if (token.type === 'open') {
      depth += 1;
      result.push(token);
      continue;
    }

    if (token.type === 'close') {
      if (depth === 0) {
        continue;
      }
      depth -= 1;
      result.push(token);
      continue;
    }

    result.push(token);
  }

  for (let index = 0; index < depth; index += 1) {
    result.push({ type: 'close' });
  }

  return result;
}

function parseTokens(tokens: Token[]): QueryFilterGroup | undefined {
  const state: ParserState = { index: 0, tokens: sanitizeTokens(tokens) };
  const node = parseOr(state);
  return node ? astToGroup(node) : undefined;
}

/** 把通用条件的括号行翻译成后端过滤分组。 */
export function conditionRowsToFilterGroup(
  rows: ConditionRow[],
): QueryFilterGroup | undefined {
  return parseTokens(buildTokens(rows));
}

function combineConditions(
  conditions: (QueryFilter | undefined)[],
  connectors: QueryLogic[],
): QueryFilterGroup | undefined {
  const tokens: Token[] = [];

  conditions.forEach((condition, index) => {
    if (!condition) {
      return;
    }

    if (tokens.length > 0) {
      tokens.push({ type: 'logic', value: connectors[index - 1] ?? 'and' });
    }
    tokens.push({ type: 'condition', filter: condition });
  });

  return parseTokens(tokens);
}

/** 把列/行组合草稿翻译成后端过滤分组。 */
export function batchDraftToFilterGroup(
  batch: BatchDraft,
  fields: QueryField[],
): QueryFilterGroup | undefined {
  const keys = batch.fields.filter(Boolean);
  if (new Set(keys).size < 2) {
    return undefined;
  }

  const connectors = keys
    .slice(0, -1)
    .map((_, index) => batch.connectors[index] ?? 'and');

  const cells = batch.rows.map((row) =>
    keys.map((key, index) => buildEqualsFilter(key, row[index], fields)),
  );

  if (batch.mode === 'row') {
    const columnGroups = keys
      .map((_key, column) =>
        normalizeFilterGroup({
          filters: cells
            .map((row) => row[column])
            .filter((filter): filter is QueryFilter => filter !== undefined),
          logic: 'or',
        }),
      )
      .filter((group): group is QueryFilterGroup => group !== undefined);

    return normalizeFilterGroup({ groups: columnGroups, logic: 'and' });
  }

  const rowGroups = cells
    .map((row) => combineConditions(row, connectors))
    .filter((group): group is QueryFilterGroup => group !== undefined);

  return normalizeFilterGroup({ groups: rowGroups, logic: 'or' });
}

/** 通用条件与列/行组合条件一起作为高级条件（AND）。 */
export function buildAdvancedFilter(
  rows: ConditionRow[],
  batch: BatchDraft,
  fields: QueryField[],
): QueryFilterGroup | undefined {
  const groups = [
    conditionRowsToFilterGroup(rows),
    batchDraftToFilterGroup(batch, fields),
  ].filter((group): group is QueryFilterGroup => group !== undefined);

  if (groups.length === 0) {
    return undefined;
  }

  if (groups.length === 1) {
    return groups[0];
  }

  return normalizeFilterGroup({ groups, logic: 'and' });
}

/** 统计已生效的条件数量，用于工具栏按钮提示。 */
export function countFilterConditions(group?: QueryFilterGroup): number {
  if (!group) {
    return 0;
  }

  return (
    (group.filters?.length ?? 0) +
    (group.groups ?? []).reduce(
      (total, child) => total + countFilterConditions(child),
      0,
    )
  );
}
