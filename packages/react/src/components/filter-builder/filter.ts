/*
 * The filter as data: plain JSON, a test for a record, and a short form for the
 * address bar. No React here.
 */

export type FilterFieldType = 'text' | 'number' | 'date' | 'options';

export type FilterOperator =
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'is'
  | 'isNot'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'before'
  | 'after'
  | 'between'
  | 'anyOf'
  | 'noneOf'
  | 'empty'
  | 'notEmpty';

export interface FilterField {
  /** The name of the property on a record. */
  id: string;
  /** What people see. */
  label: string;
  /** Decides the operators and the editor for the value. */
  type: FilterFieldType;
  /** The choices of an `options` field. */
  options?: readonly { value: string; label: string }[];
}

/** One end or one item. A date is `2026-06-10`. */
export type FilterScalar = string | number | null;

/** Two ends for `between`, a list of choices for `anyOf` and `noneOf`. */
export type FilterOperand = FilterScalar | FilterScalar[];

export interface FilterCondition {
  id: string;
  field: string;
  operator: FilterOperator;
  value?: FilterOperand;
}

export interface FilterGroup {
  id: string;
  join: 'and' | 'or';
  /** Conditions, and at the top level also groups of them. */
  rules: (FilterCondition | FilterGroup)[];
}

export const OPERATORS: Record<FilterFieldType, readonly FilterOperator[]> = {
  text: ['contains', 'notContains', 'is', 'isNot', 'startsWith', 'empty', 'notEmpty'],
  number: ['is', 'isNot', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  date: ['is', 'before', 'after', 'between', 'empty', 'notEmpty'],
  options: ['anyOf', 'noneOf', 'empty', 'notEmpty'],
};

export const isGroup = (rule: FilterCondition | FilterGroup): rule is FilterGroup => 'rules' in rule;

/** A filter with nothing in it, which lets everything through. */
export function emptyFilter(): FilterGroup {
  return { id: 'root', join: 'and', rules: [] };
}

/** How an operator wants its value. */
export function shapeOf(operator: FilterOperator): 'none' | 'one' | 'range' | 'list' {
  if (operator === 'empty' || operator === 'notEmpty') return 'none';
  if (operator === 'between') return 'range';
  if (operator === 'anyOf' || operator === 'noneOf') return 'list';
  return 'one';
}

const blank = (value: unknown): boolean =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

/** Whether a condition says enough to be applied. One that does not is ignored. */
export function isComplete({ operator, value }: FilterCondition): boolean {
  const shape = shapeOf(operator);
  if (shape === 'none') return true;
  if (shape === 'range') return Array.isArray(value) && value.some((end) => !blank(end));
  return !blank(value);
}

function test(record: unknown, rule: FilterCondition, type: FilterFieldType): boolean {
  const { operator, value } = rule;
  if (operator === 'empty') return blank(record);
  if (operator === 'notEmpty') return !blank(record);
  if (operator === 'anyOf' || operator === 'noneOf') {
    const wanted = new Set((Array.isArray(value) ? value : [value]).map(String));
    const found = (Array.isArray(record) ? record : [record]).some((item) => !blank(item) && wanted.has(String(item)));
    return operator === 'anyOf' ? found : !found;
  }
  if (type === 'text') {
    const text = blank(record) ? '' : String(record).toLowerCase();
    const part = String(value).toLowerCase();
    if (operator === 'contains') return text.includes(part);
    if (operator === 'notContains') return !text.includes(part);
    if (operator === 'startsWith') return text.startsWith(part);
    return operator === 'isNot' ? text !== part : text === part;
  }
  if (blank(record)) return operator === 'isNot';
  // Days in ISO form sort as text. Anything after the day is left out.
  const own = type === 'number' ? Number(record) : String(record).slice(0, 10);
  const to = (end: FilterScalar | undefined): string | number => (type === 'number' ? Number(end) : String(end));
  if (operator === 'between') {
    const [from, until] = Array.isArray(value) ? value : [];
    return (blank(from) || own >= to(from)) && (blank(until) || own <= to(until));
  }
  const other = to(value as FilterScalar);
  if (operator === 'isNot') return own !== other;
  if (operator === 'gt' || operator === 'after') return own > other;
  if (operator === 'gte') return own >= other;
  if (operator === 'lt' || operator === 'before') return own < other;
  if (operator === 'lte') return own <= other;
  return own === other;
}

/** `true` when the rule passes, `null` when there is nothing in it to apply. */
function evaluate(
  record: Readonly<Record<string, unknown>>,
  group: FilterGroup,
  types: ReadonlyMap<string, FilterFieldType>,
): boolean | null {
  const results: boolean[] = [];
  for (const rule of group.rules) {
    if (isGroup(rule)) {
      const result = evaluate(record, rule, types);
      if (result !== null) results.push(result);
      continue;
    }
    const type = types.get(rule.field);
    if (type && isComplete(rule)) results.push(test(record[rule.field], rule, type));
  }
  if (!results.length) return null;
  return group.join === 'and' ? results.every(Boolean) : results.some(Boolean);
}

/**
 * Whether a record passes the filter. Conditions that are not filled in yet are
 * ignored, so a half-made filter never empties the list.
 */
export function matchesFilter(
  record: Readonly<Record<string, unknown>>,
  filter: FilterGroup,
  fields: readonly FilterField[],
): boolean {
  return evaluate(record, filter, new Map(fields.map((field) => [field.id, field.type]))) ?? true;
}

type Packed = [string, string, FilterOperand?] | ['and' | 'or', Packed[]];

function pack(rule: FilterCondition | FilterGroup): Packed {
  if (isGroup(rule)) return [rule.join, rule.rules.map(pack)];
  return rule.value === undefined || shapeOf(rule.operator) === 'none'
    ? [rule.field, rule.operator]
    : [rule.field, rule.operator, rule.value];
}

/**
 * The filter as a short text for a query parameter, `''` when it is empty. Give
 * it to `URLSearchParams`, which does the escaping.
 */
export function filterToParam(filter: FilterGroup): string {
  return filter.rules.length ? JSON.stringify(pack(filter)) : '';
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function scalar(value: unknown, type: FilterFieldType): FilterScalar {
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  return type !== 'date' || DAY.test(value) ? value : null;
}

/** A value of the right shape for this operator, keeping what still fits. */
export function fitValue(value: unknown, operator: FilterOperator, type: FilterFieldType): FilterOperand | undefined {
  const shape = shapeOf(operator);
  if (shape === 'none') return undefined;
  const items: unknown[] = Array.isArray(value) ? value : [value];
  if (shape === 'list') return items.map((item) => scalar(item, type)).filter((item) => item !== null);
  if (shape === 'range') return [scalar(items[0], type), scalar(items[1], type)];
  return scalar(items[0], type);
}

/**
 * Reads what `filterToParam` wrote. An address can be edited by anyone, so what
 * does not fit the fields is left out and nothing ever throws.
 */
export function filterFromParam(param: string | null | undefined, fields: readonly FilterField[]): FilterGroup {
  let data: unknown;
  try {
    data = JSON.parse(param || '');
  } catch {
    return emptyFilter();
  }
  let count = 0;
  const known = new Map(fields.map((field) => [field.id, field.type]));
  const isPackedGroup = (item: unknown): item is [string, unknown[]] =>
    Array.isArray(item) && (item[0] === 'and' || item[0] === 'or') && Array.isArray(item[1]);

  const read = (item: [string, unknown[]], depth: number, id: string): FilterGroup => {
    const rules: (FilterCondition | FilterGroup)[] = [];
    for (const entry of item[1]) {
      // A limit, so a made-up address cannot fill the page.
      if (count >= 50 || !Array.isArray(entry)) continue;
      if (isPackedGroup(entry)) {
        if (depth === 0) rules.push(read(entry, 1, `p${++count}`));
        continue;
      }
      const [field, operator, value] = entry as [unknown, unknown, unknown];
      const type = typeof field === 'string' ? known.get(field) : undefined;
      if (!type || !OPERATORS[type].includes(operator as FilterOperator)) continue;
      const fitted = fitValue(value, operator as FilterOperator, type);
      rules.push({
        id: `p${++count}`,
        field: field as string,
        operator: operator as FilterOperator,
        ...(fitted === undefined ? null : { value: fitted }),
      });
    }
    return { id, join: item[0] === 'or' ? 'or' : 'and', rules };
  };

  return isPackedGroup(data) ? read(data, 0, 'root') : emptyFilter();
}
