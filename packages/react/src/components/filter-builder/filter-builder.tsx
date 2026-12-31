'use client';

import { ListFilterIcon, PlusIcon, XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button } from '../button/button.tsx';
import { DatePickerButton } from '../date-picker/date-picker.tsx';
import { Input } from '../input/input.tsx';
import { useDirection, useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberField, NumberFieldInput } from '../number-field/number-field.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select/select.tsx';
import { Swap } from '../swap/swap.tsx';
import {
  emptyFilter,
  fitValue,
  isGroup,
  OPERATORS,
  shapeOf,
  type FilterCondition,
  type FilterField,
  type FilterGroup,
  type FilterOperand,
  type FilterOperator,
  type FilterScalar,
} from './filter.ts';

const defaultLabels = defineLabels({
  where: 'Where',
  and: 'and',
  or: 'or',
  switchJoin: 'Joined with “{join}”. Change for all of these.',
  field: 'Field',
  operator: 'Operator',
  value: 'Value',
  from: 'From',
  to: 'To',
  choose: 'Choose',
  condition: 'Condition {number}',
  group: 'Group of conditions',
  addCondition: 'Add condition',
  addGroup: 'Add group',
  remove: 'Remove condition',
  removeGroup: 'Remove group',
  clear: 'Clear all',
  empty: 'No filters. Everything is shown.',
  added: 'Condition added',
  removed: 'Condition removed',
  groupAdded: 'Group added',
  groupRemoved: 'Group removed',
  contains: 'contains',
  notContains: 'does not contain',
  startsWith: 'starts with',
  is: 'is',
  isNot: 'is not',
  gt: 'is over',
  gte: 'is at least',
  lt: 'is under',
  lte: 'is at most',
  before: 'is before',
  after: 'is after',
  between: 'is between',
  anyOf: 'is any of',
  noneOf: 'is none of',
  isEmpty: 'is empty',
  notEmpty: 'is not empty',
});

type Labels = typeof defaultLabels;

const operatorLabel = (labels: Labels, operator: FilterOperator): string =>
  labels[operator === 'empty' ? 'isEmpty' : operator] as string;

interface FilterBuilderContextValue {
  fields: readonly FilterField[];
  labels: Labels;
  disabled: boolean;
  change: (id: string, next: FilterCondition) => void;
  add: (groupId: string) => void;
  addGroup: () => void;
  remove: (id: string) => void;
  flip: (groupId: string) => void;
}

const FilterBuilderContext = createContext<FilterBuilderContextValue | null>(null);

function useFilterBuilder(): FilterBuilderContextValue {
  const context = use(FilterBuilderContext);
  if (!context) throw new Error('Filter builder parts have to be inside a FilterBuilder.');
  return context;
}

/** Applies a change to the group or condition with this id. `null` takes it out. */
function edit(
  group: FilterGroup,
  id: string,
  apply: (rule: FilterCondition | FilterGroup) => FilterCondition | FilterGroup | null,
): FilterGroup {
  if (group.id === id) return (apply(group) as FilterGroup | null) ?? emptyFilter();
  const rules = group.rules.flatMap((rule) => {
    if (rule.id === id) return apply(rule) ?? [];
    if (!isGroup(rule)) return rule;
    const next = edit(rule, id, apply);
    // A group goes with its last condition.
    return next.rules.length || !rule.rules.length ? next : [];
  });
  return { ...group, rules };
}

const idsOf = (group: FilterGroup): string[] => [
  group.id,
  ...group.rules.flatMap((rule) => (isGroup(rule) ? idsOf(rule) : rule.id)),
];

function newId(taken: Set<string>): string {
  let number = 1;
  while (taken.has(`c${number}`)) number++;
  taken.add(`c${number}`);
  return `c${number}`;
}

const firstRule = (fields: readonly FilterField[], id: string): FilterCondition => {
  const field = fields[0];
  const operator = OPERATORS[field?.type ?? 'text'][0] ?? 'contains';
  const value = fitValue(undefined, operator, field?.type ?? 'text');
  return { id, field: field?.id ?? '', operator, ...(value === undefined ? null : { value }) };
};

// One piece of the block. The one you are working in comes loose from it.
const segment =
  'relative flex min-w-0 rounded-md [transition:border-radius_var(--spring-loose)] motion-reduce:transition-none focus-within:rounded-lg has-data-popup-open:rounded-lg';
// Whatever the editor is made of takes the corners of the piece it sits in.
const inherit = '**:rounded-[inherit]!';

export interface FilterBuilderProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What can be filtered on. */
  fields: readonly FilterField[];
  /** The filter, as plain JSON. */
  value?: FilterGroup;
  /** The starting filter when you do not control it. */
  defaultValue?: FilterGroup;
  /** Called with the whole filter after every change. */
  onValueChange?: (value: FilterGroup) => void;
  /**
   * Shows the filter but does not let it change.
   * @default false
   */
  disabled?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<Labels>;
}

/** Conditions on your data, each cut into field, operator and value. */
function FilterBuilder({
  fields,
  value: valueProp,
  defaultValue,
  onValueChange,
  disabled = false,
  labels: own,
  className,
  ...props
}: FilterBuilderProps) {
  const labels = useLabels('filter-builder', defaultLabels, own);
  const [value, setValue] = useControllableState<FilterGroup>({
    value: valueProp,
    defaultValue: defaultValue ?? emptyFilter(),
    onChange: onValueChange,
  });
  const root = useRef<HTMLDivElement>(null);
  /** What should take focus once it is on screen. */
  const pending = useRef<string | null>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useLayoutEffect(() => {
    const selector = pending.current;
    if (!selector) return;
    pending.current = null;
    const target = [...(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])].find(
      (element) => !element.closest('[data-ghost]'),
    );
    target?.focus();
  });

  const focusOn = (id: string): string => `[data-rule="${id}"] [data-slot=select-trigger]`;

  const context: FilterBuilderContextValue = {
    fields,
    labels,
    disabled,
    change: (id, next) => setValue((current) => edit(current, id, () => next)),
    add: (groupId) => {
      const id = newId(new Set(idsOf(value)));
      pending.current = focusOn(id);
      setValue(edit(value, groupId, (group) => ({ ...(group as FilterGroup), rules: [...(group as FilterGroup).rules, firstRule(fields, id)] })));
      announce(labels.added);
    },
    addGroup: () => {
      const taken = new Set(idsOf(value));
      const group: FilterGroup = { id: newId(taken), join: value.join === 'and' ? 'or' : 'and', rules: [] };
      const id = newId(taken);
      group.rules.push(firstRule(fields, id));
      pending.current = focusOn(id);
      setValue({ ...value, rules: [...value.rules, group] });
      announce(labels.groupAdded);
    },
    remove: (id) => {
      const parent = [value, ...value.rules.filter(isGroup)].find((group) => group.rules.some((rule) => rule.id === id));
      if (!parent) return;
      const index = parent.rules.findIndex((rule) => rule.id === id);
      const removed = parent.rules[index];
      const next = parent.rules[index + 1] ?? parent.rules[index - 1];
      // Focus goes to the neighbour, never back to the top of the page.
      const lastInGroup = !next && parent.id !== value.id;
      pending.current = next
        ? focusOn(isGroup(next) ? (next.rules[0]?.id ?? '') : next.id)
        : `[data-add="${lastInGroup ? value.id : parent.id}"]`;
      setValue(edit(value, id, () => null));
      announce(removed && isGroup(removed) ? labels.groupRemoved : labels.removed);
    },
    flip: (groupId) =>
      setValue(edit(value, groupId, (group) => ({ ...(group as FilterGroup), join: (group as FilterGroup).join === 'and' ? 'or' : 'and' }))),
  };

  return (
    <FilterBuilderContext value={context}>
      <div
        ref={root}
        data-slot="filter-builder"
        className={cn('@container/filter flex w-full min-w-0 flex-col gap-2', className)}
        {...props}
      >
        {/* The buttons below follow the list instead of jumping when a row goes. */}
        <AutoHeight>
          {value.rules.length ? (
            <Rules group={value} />
          ) : (
            <p className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
              <ListFilterIcon aria-hidden="true" className="size-4 shrink-0" />
              {labels.empty}
            </p>
          )}
        </AutoHeight>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" data-add={value.id} disabled={disabled} onClick={() => context.add(value.id)}>
            <PlusIcon aria-hidden="true" />
            {labels.addCondition}
          </Button>
          <Button variant="ghost" size="sm" disabled={disabled} onClick={context.addGroup}>
            <PlusIcon aria-hidden="true" />
            {labels.addGroup}
          </Button>
          {value.rules.length ? (
            <Button
              variant="ghost"
              size="sm"
              className="ms-auto text-muted-foreground"
              disabled={disabled}
              onClick={() => {
                pending.current = `[data-add="${value.id}"]`;
                setValue({ ...value, rules: [] });
              }}
            >
              {labels.clear}
            </Button>
          ) : null}
        </div>
      </div>
    </FilterBuilderContext>
  );
}

/** The conditions of one group, each led by the word that joins it to the one before. */
function Rules({ group, nested = false }: { group: FilterGroup; nested?: boolean }) {
  const { labels, disabled, flip } = useFilterBuilder();
  const list = useListMotion<HTMLUListElement>();
  const locale = useLocale();
  const join = group.join === 'and' ? labels.and : labels.or;

  return (
    <ul ref={list} data-slot="filter-builder-list" className="relative flex min-w-0 flex-col gap-2">
      {group.rules.map((rule, index) => (
        // Where there is no room beside it, the word goes above its condition.
        <li
          key={rule.id}
          data-rule={rule.id}
          className={cn(
            'flex min-w-0 items-start gap-2 @max-[26rem]/filter:flex-col @max-[26rem]/filter:items-stretch @max-[26rem]/filter:gap-1',
            nested && '@max-[38rem]/filter:flex-col @max-[38rem]/filter:items-stretch @max-[38rem]/filter:gap-1',
          )}
        >
          {/* Every join word of a group rolls over together when it is changed. */}
          <span
            data-slot="filter-builder-join"
            className={cn(
              'flex h-8 w-14 shrink-0 items-center justify-center text-sm pointer-coarse:h-11',
              '@max-[26rem]/filter:h-auto @max-[26rem]/filter:self-start',
              nested && '@max-[38rem]/filter:h-auto @max-[38rem]/filter:self-start',
            )}
          >
            {index === 1 ? (
              <Button
                variant="secondary"
                size="sm"
                className="w-full px-1"
                disabled={disabled}
                title={fillLabel(locale, labels.switchJoin, { join })}
                aria-description={fillLabel(locale, labels.switchJoin, { join })}
                onClick={() => flip(group.id)}
              >
                <Swap value={join}>{join}</Swap>
              </Button>
            ) : (
              <Swap value={index ? join : labels.where} className="text-muted-foreground">
                {index ? join : labels.where}
              </Swap>
            )}
          </span>
          {isGroup(rule) ? <Group group={rule} /> : <Condition rule={rule} number={index + 1} />}
        </li>
      ))}
    </ul>
  );
}

function Group({ group }: { group: FilterGroup }) {
  const { labels, disabled, add, remove } = useFilterBuilder();
  return (
    <div
      role="group"
      aria-label={labels.group}
      data-slot="filter-builder-group"
      className="flex min-w-0 flex-1 flex-col gap-2 rounded-xl border border-transparent bg-muted p-2 forced-colors:border-[CanvasText]"
    >
      <Rules group={group} nested />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" data-add={group.id} disabled={disabled} onClick={() => add(group.id)}>
          <PlusIcon aria-hidden="true" />
          {labels.addCondition}
        </Button>
        <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={disabled} onClick={() => remove(group.id)}>
          <XIcon aria-hidden="true" />
          {labels.removeGroup}
        </Button>
      </div>
    </div>
  );
}

/** One condition: a block cut into what, how, and which value. */
function Condition({ rule, number }: { rule: FilterCondition; number: number }) {
  const { fields, labels, disabled, change, remove } = useFilterBuilder();
  const locale = useLocale();
  const field = fields.find((item) => item.id === rule.field);
  const type = field?.type ?? 'text';
  const shape = shapeOf(rule.operator);
  const valued = shape !== 'none';

  const choose = (nextField: string, operator: FilterOperator): void => {
    const nextType = fields.find((item) => item.id === nextField)?.type ?? 'text';
    const operators = OPERATORS[nextType];
    const kept = operators.includes(operator) ? operator : (operators[0] as FilterOperator);
    // A value survives a change of operator, not a change of field.
    const value = fitValue(nextField === rule.field ? rule.value : undefined, kept, nextType);
    change(rule.id, { id: rule.id, field: nextField, operator: kept, ...(value === undefined ? null : { value }) });
  };

  return (
    <div
      role="group"
      aria-label={fillLabel(locale, labels.condition, { number })}
      data-slot="filter-builder-condition"
      className={cn(
        'sn-cut-x w-fit max-w-full min-w-0',
        // The neighbours of the loose piece take outer corners where they face it.
        '[&>*:has(+:focus-within)]:rounded-e-lg [&>*:has(+*_[data-popup-open])]:rounded-e-lg [&>:focus-within+*]:rounded-s-lg [&>:has([data-popup-open])+*]:rounded-s-lg',
        // Narrow: what and how on the first line, the value across the second.
        '@max-[38rem]/filter:grid @max-[38rem]/filter:w-full @max-[38rem]/filter:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]',
      )}
    >
      <div data-part="field" className={cn(segment, inherit, 'w-36 @max-[38rem]/filter:w-auto', valued ? '@max-[38rem]/filter:rounded-es-[var(--radius-cut)]' : '@max-[38rem]/filter:rounded-es-md')}>
        <Select
          items={fields.map((item) => ({ value: item.id, label: item.label }))}
          value={rule.field}
          disabled={disabled}
          onValueChange={(next) => next && choose(next, rule.operator)}
        >
          <SelectTrigger size="sm" aria-label={labels.field}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {fields.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div data-part="operator" className={cn(segment, inherit, 'w-36 @max-[38rem]/filter:w-auto @max-[38rem]/filter:rounded-b-[var(--radius-cut)]!', !valued && '@max-[38rem]/filter:rounded-b-[var(--radius-cut)]!')}>
        <Select
          items={OPERATORS[type].map((item) => ({ value: item, label: operatorLabel(labels, item) }))}
          value={rule.operator}
          disabled={disabled}
          onValueChange={(next) => next && choose(rule.field, next as FilterOperator)}
        >
          <SelectTrigger size="sm" aria-label={labels.operator}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OPERATORS[type].map((item) => (
              <SelectItem key={item} value={item}>
                {operatorLabel(labels, item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {valued ? <Operand rule={rule} field={field} /> : null}
      <div
        data-part="remove"
        className={cn(
          segment,
          '@max-[38rem]/filter:col-start-3 @max-[38rem]/filter:row-start-1',
          valued && '@max-[38rem]/filter:rounded-ee-[var(--radius-cut)]',
        )}
      >
        <button
          type="button"
          aria-label={labels.remove}
          disabled={disabled}
          onClick={() => remove(rule.id)}
          className="sn-press sn-focus sn-target sn-well relative grid h-8 w-8 cursor-pointer place-items-center rounded-[inherit]! text-muted-foreground not-disabled:hover:bg-accent not-disabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-full"
        >
          <XIcon aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** The last piece of a condition: an editor that suits the field and the operator. */
function Operand({ rule, field }: { rule: FilterCondition; field: FilterField | undefined }) {
  const { labels, disabled, change } = useFilterBuilder();
  const direction = useDirection();
  const type = field?.type ?? 'text';
  const shape = shapeOf(rule.operator);
  const kind = `${type}-${shape}`;
  const first = useRef(kind);

  // A new kind of editor slides out of the operator that asked for it.
  const arrive = (element: HTMLDivElement | null): void => {
    if (!element || first.current === kind) return;
    first.current = kind;
    motion(element, { opacity: [0, 1] }, { duration: 160 });
    motion(element, { translate: [`${direction === 'rtl' ? 10 : -10}px 0`, '0 0'] }, { spring: 'pop' });
  };

  const set = (value: FilterOperand): void => change(rule.id, { ...rule, value });

  const editor = (value: FilterScalar, onChange: (next: FilterScalar) => void, name: string): ReactNode => {
    if (type === 'number') {
      return (
        <NumberField size="sm" className="w-full" disabled={disabled} value={typeof value === 'number' ? value : null} onValueChange={onChange}>
          <NumberFieldInput aria-label={name} placeholder={name} className="px-2.5 text-start" />
        </NumberField>
      );
    }
    if (type === 'date') {
      return (
        <DatePickerButton
          size="sm"
          className="font-normal"
          aria-label={name}
          disabled={disabled}
          value={typeof value === 'string' && value ? value : null}
          onValueChange={onChange}
        />
      );
    }
    return (
      <Input
        size="sm"
        aria-label={name}
        placeholder={name}
        disabled={disabled}
        value={typeof value === 'string' ? value : ''}
        onValueChange={onChange}
      />
    );
  };

  const place =
    '@max-[38rem]/filter:col-span-3 @max-[38rem]/filter:row-start-2 @max-[38rem]/filter:w-auto @max-[38rem]/filter:rounded-t-[var(--radius-cut)]! @max-[38rem]/filter:rounded-b-md';

  if (shape === 'range') {
    const [from = null, until = null] = Array.isArray(rule.value) ? rule.value : [];
    return (
      <div key={kind} ref={arrive} data-part="value" className={cn('flex w-60 min-w-0 gap-(--cut,2px) rounded-[var(--radius-cut)]', place)}>
        <div className={cn(segment, inherit, 'flex-1 rounded-[inherit] rounded-e-[var(--radius-cut)]!')}>
          {editor(from, (next) => set([next, until]), labels.from)}
        </div>
        <div className={cn(segment, inherit, 'flex-1 rounded-[inherit] rounded-s-[var(--radius-cut)]!')}>
          {editor(until, (next) => set([from, next]), labels.to)}
        </div>
      </div>
    );
  }

  return (
    <div key={kind} ref={arrive} data-part="value" className={cn(segment, inherit, 'w-44', place)}>
      {shape === 'list' ? (
        <Select
          multiple
          items={field?.options ?? []}
          value={Array.isArray(rule.value) ? (rule.value as string[]) : []}
          disabled={disabled}
          onValueChange={set}
        >
          <SelectTrigger size="sm" aria-label={labels.value}>
            <SelectValue limit={1} placeholder={labels.choose} />
          </SelectTrigger>
          <SelectContent>
            {(field?.options ?? []).map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        editor(Array.isArray(rule.value) ? null : (rule.value ?? null), set, labels.value)
      )}
    </div>
  );
}

export { FilterBuilder };
export {
  emptyFilter,
  filterFromParam,
  filterToParam,
  isComplete,
  isGroup,
  matchesFilter,
  OPERATORS,
  type FilterCondition,
  type FilterField,
  type FilterFieldType,
  type FilterGroup,
  type FilterOperand,
  type FilterOperator,
  type FilterScalar,
} from './filter.ts';
