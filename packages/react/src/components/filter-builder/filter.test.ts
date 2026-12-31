import { describe, expect, it } from 'vitest';
import {
  emptyFilter,
  filterFromParam,
  filterToParam,
  matchesFilter,
  type FilterCondition,
  type FilterField,
  type FilterGroup,
} from './filter.ts';

const fields: FilterField[] = [
  { id: 'name', label: 'Name', type: 'text' },
  { id: 'total', label: 'Total', type: 'number' },
  { id: 'day', label: 'Day', type: 'date' },
  { id: 'tags', label: 'Tags', type: 'options' },
];
const record = { name: 'Maja Lindqvist', total: 0, day: '2026-06-10T09:00', tags: ['vip', 'new'] };

const rule = (field: string, operator: FilterCondition['operator'], value?: FilterCondition['value']): FilterCondition => ({
  id: `${field}-${operator}`,
  field,
  operator,
  value,
});
const all = (...rules: FilterGroup['rules']): FilterGroup => ({ ...emptyFilter(), rules });
const passes = (...rules: FilterGroup['rules']) => matchesFilter(record, all(...rules), fields);

describe('matchesFilter', () => {
  it('compares each kind of field', () => {
    expect(passes(rule('name', 'contains', 'LIND'), rule('name', 'startsWith', 'ma'))).toBe(true);
    expect(passes(rule('name', 'isNot', 'maja lindqvist'))).toBe(false);
    expect(passes(rule('total', 'is', 0), rule('total', 'lt', 1), rule('total', 'between', [null, 5]))).toBe(true);
    expect(passes(rule('total', 'gt', 0))).toBe(false);
    expect(passes(rule('day', 'is', '2026-06-10'), rule('day', 'between', ['2026-06-10', '2026-06-10']))).toBe(true);
    expect(passes(rule('day', 'before', '2026-06-10'))).toBe(false);
    expect(passes(rule('tags', 'anyOf', ['vip']), rule('tags', 'noneOf', ['old']), rule('tags', 'notEmpty'))).toBe(true);
    expect(passes(rule('tags', 'empty'))).toBe(false);
  });

  it('ignores what is not filled in, also in an or group', () => {
    expect(passes(rule('name', 'contains', ''), rule('total', 'between', [null, null]), rule('tags', 'anyOf', []))).toBe(true);
    const or: FilterGroup = { id: 'g', join: 'or', rules: [rule('name', 'is', 'nobody'), rule('total', 'gt', null)] };
    expect(passes(or)).toBe(false);
    expect(passes({ ...or, rules: [rule('name', 'is', '')] })).toBe(true);
  });

  it('joins with or', () => {
    expect(passes({ id: 'g', join: 'or', rules: [rule('total', 'gt', 5), rule('name', 'contains', 'maja')] })).toBe(true);
  });
});

describe('the address form', () => {
  it('goes there and back', () => {
    const filter = all(rule('name', 'contains', 'a&b="c"'), {
      id: 'g',
      join: 'or',
      rules: [rule('total', 'between', [1, null]), rule('day', 'empty'), rule('tags', 'anyOf', ['vip'])],
    });
    const param = new URLSearchParams({ f: filterToParam(filter) }).toString();
    const back = filterFromParam(new URLSearchParams(param).get('f'), fields);
    expect(filterToParam(back)).toBe(filterToParam(filter));
    expect(filterToParam(emptyFilter())).toBe('');
  });

  it('drops what does not fit and never throws', () => {
    for (const bad of [null, '', '{', '5', '{"a":1}', '["xor",[]]']) expect(filterFromParam(bad, fields)).toEqual(emptyFilter());
    const read = filterFromParam(
      '["and",[["gone","is","x"],["name","gt",1],["total","is","12"],["day","is","tomorrow"],7,["and",[["or",[["name","is","deep"]]]]]]]',
      fields,
    );
    expect(read.rules.map((item) => ('field' in item ? [item.field, item.value] : item.rules))).toEqual([
      ['total', null],
      ['day', null],
      [],
    ]);
  });
});
