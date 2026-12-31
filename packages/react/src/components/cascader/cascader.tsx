'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from 'react';
import { flushSync } from 'react-dom';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { collator } from '../../lib/intl.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '../drawer/drawer.tsx';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../popover/popover.tsx';
import { SearchField } from '../search-field/search-field.tsx';
import { Spinner } from '../spinner/spinner.tsx';

const defaultLabels = defineLabels({
  placeholder: 'Choose',
  options: 'Options',
  search: 'Search',
  results: { one: '{count} match', other: '{count} matches' },
  noMatch: 'No matches',
  empty: 'Nothing here',
  loading: 'Loading',
  failed: 'Could not load. Try again',
  deeper: 'opens a list',
  back: 'Back',
  choose: 'Choose {name}',
});

export type CascaderLabels = typeof defaultLabels;

export interface CascaderNode {
  /** Unique among its siblings. */
  value: string;
  /** The name in the list and in the field. */
  label: string;
  /** The next level. Leave it out for a leaf. */
  children?: CascaderNode[];
  /** True when `loadChildren` fetches the next level. */
  hasChildren?: boolean;
  /** Cannot be opened or chosen. */
  disabled?: boolean;
}

export interface CascaderProps
  extends Omit<ComponentProps<'button'>, 'value' | 'defaultValue' | 'onChange' | 'name' | 'children'> {
  /** The first level, with the levels under it. */
  items: CascaderNode[];
  /** The chosen path, from the first level down, when you own it. */
  value?: string[];
  /**
   * The path chosen to start with.
   * @default []
   */
  defaultValue?: string[];
  /** Called with the chosen path and the nodes along it. */
  onValueChange?: (value: string[], nodes: CascaderNode[]) => void;
  /** Whether the list is open, when you own it. */
  open?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Fetches the level under a node with `hasChildren`, the first time it opens. */
  loadChildren?: (node: CascaderNode, path: string[]) => Promise<CascaderNode[]>;
  /**
   * `leaf` takes only the last level. `any` also lets a level with more under it
   * be the answer.
   * @default 'leaf'
   */
  selectable?: 'leaf' | 'any';
  /**
   * Puts a search box over the lists. It looks through whole paths, in what has
   * been loaded.
   * @default false
   */
  searchable?: boolean;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** Sends the last value of the path with the surrounding form. */
  name?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<CascaderLabels>;
}

const SEPARATOR = '\u001f';
const keyOf = (path: string[]): string => path.join(SEPARATOR);
const RESULTS = 100;

interface Column {
  path: string[];
  parent: CascaderNode | null;
  /** `undefined` while they are being fetched. */
  nodes: CascaderNode[] | undefined;
}

interface Found {
  path: string[];
  nodes: CascaderNode[];
}

const Separator = () => (
  <ChevronRightIcon
    aria-hidden="true"
    className="size-3.5 shrink-0 text-muted-foreground rtl:-scale-x-100"
  />
);

/** The field itself, with the input that carries its value into a form. A `Field` around it gives the name. */
function Trigger({ name, sent, disabled, form, ...props }: ComponentProps<'button'> & { sent: string }) {
  return (
    <>
      <button {...props} disabled={disabled} form={form} />
      {name ? <input type="hidden" name={name} form={form} value={sent} disabled={disabled} /> : null}
    </>
  );
}

/** Picks one thing through levels, such as a country, then a region, then a city. */
function Cascader({
  items,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  open: openProp,
  onOpenChange,
  loadChildren,
  selectable = 'leaf',
  searchable = false,
  placeholder,
  name,
  disabled,
  labels: own,
  className,
  onKeyDown,
  ref,
  'aria-describedby': describedBy,
  ...props
}: CascaderProps) {
  const labels = useLabels('cascader', defaultLabels, own);
  const locale = useLocale();
  const phone = useMediaQuery('(max-width: 639px)');
  const [value, setValue] = useControllableState<string[]>({ value: valueProp, defaultValue });
  const [open, setOpenState] = useControllableState({ value: openProp, defaultValue: false, onChange: onOpenChange });
  const [trail, setTrail] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [loaded, setLoaded] = useState<Record<string, CascaderNode[]>>({});
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = useState<Record<string, string>>({});
  const pending = useRef(new Set<string>());
  const content = useRef<HTMLDivElement | null>(null);
  // Where focus waits while the level it is going into is fetched.
  const waiting = useRef<Element | null>(null);
  const initial = useRef(value);
  // A form reset puts the hidden input back, so what is shown has to go with it.
  const watchForm = useCallback(
    (node: HTMLButtonElement | null) => {
      const form = node?.form;
      if (!form) return;
      const reset = (event: Event): void => {
        if (!event.defaultPrevented) setValue(initial.current);
      };
      form.addEventListener('reset', reset);
      return () => form.removeEventListener('reset', reset);
    },
    [setValue],
  );
  const refs = useMemo(() => mergeRefs<HTMLButtonElement>(watchForm, ref), [watchForm, ref]);
  // Only what a pointer did is worth watching; the keyboard is quicker than that.
  const pointer = useRef(false);

  const under = (node: CascaderNode, path: string[]): CascaderNode[] | undefined =>
    node.children ?? loaded[keyOf(path)];
  const isBranch = (node: CascaderNode): boolean => Boolean(node.hasChildren || node.children);

  /** The nodes along a path, as far as they are known. */
  const walk = (path: string[]): CascaderNode[] => {
    const nodes: CascaderNode[] = [];
    let level: CascaderNode[] | undefined = items;
    for (const [index, part] of path.entries()) {
      const node: CascaderNode | undefined = level?.find((entry) => entry.value === part);
      if (!node) break;
      nodes.push(node);
      level = under(node, path.slice(0, index + 1));
    }
    return nodes;
  };

  const load = (node: CascaderNode, path: string[]): void => {
    const key = keyOf(path);
    if (!loadChildren || !node.hasChildren || under(node, path) || pending.current.has(key)) return;
    pending.current.add(key);
    setFailed((now) => new Set([...now].filter((entry) => entry !== key)));
    loadChildren(node, path).then(
      (found) => {
        pending.current.delete(key);
        setLoaded((now) => ({ ...now, [key]: found }));
      },
      () => {
        pending.current.delete(key);
        setFailed((now) => new Set(now).add(key));
        announce(labels.failed, 'assertive');
      },
    );
  };

  const shownValue = walk(value);
  // A chosen path that has not been fetched yet is fetched, so the field can name it.
  useEffect(() => {
    const node = shownValue.at(-1);
    if (node && shownValue.length < value.length && !failed.has(keyOf(value.slice(0, shownValue.length)))) {
      load(node, value.slice(0, shownValue.length));
    }
  });
  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const columns: Column[] = [{ path: [], parent: null, nodes: items }];
  for (const [index, node] of walk(trail).entries()) {
    if (!isBranch(node)) break;
    const path = trail.slice(0, index + 1);
    columns.push({ path, parent: node, nodes: under(node, path) });
  }

  const results: Found[] = [];
  const words = query.trim().toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  if (words.length) {
    const search = (nodes: CascaderNode[], path: string[], above: CascaderNode[]): void => {
      for (const node of nodes) {
        if (node.disabled || results.length >= RESULTS) continue;
        const here = [...path, node.value];
        const chain = [...above, node];
        const text = chain.map((entry) => entry.label).join(' ').toLocaleLowerCase(locale);
        if ((selectable === 'any' || !isBranch(node)) && words.every((word) => text.includes(word))) {
          results.push({ path: here, nodes: chain });
        }
        const next = under(node, here);
        if (next) search(next, here, chain);
      }
    };
    search(items, [], []);
  }
  const found = results.length;
  useEffect(() => {
    if (query.trim()) announce(found ? fillLabel(locale, labels.results, { count: found }) : labels.noMatch);
  }, [query, found, labels, locale]);

  // Every opening starts at the chosen path, also when the parent is the one that opens it.
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const nodes = walk(value);
      const last = nodes.at(-1);
      setTrail(value.slice(0, last && isBranch(last) && !phone ? nodes.length : Math.max(0, nodes.length - 1)));
      setQuery('');
    }
  }

  const setOpen = (next: boolean): void => {
    if (next) pointer.current = false;
    setOpenState(next);
  };

  const rowElement = (column: number, entry: string | undefined): HTMLElement | null => {
    const list = content.current?.querySelector<HTMLElement>(`[data-cascader-column="${column}"]`);
    if (!list) return null;
    const rows = [...list.querySelectorAll<HTMLElement>(':scope > [data-cascader-row]:not([data-ghost])')];
    return rows.find((row) => row.dataset.cascaderRow === entry) ?? rows[0] ?? null;
  };
  const columnIndex = (column: number): number => (phone || words.length ? 0 : column);

  const choose = (path: string[], close: boolean): void => {
    setValue(path);
    onValueChange?.(path, walk(path));
    if (close) setOpen(false);
  };

  /** Shows what is under a row. */
  const enter = (node: CascaderNode, path: string[], focus: boolean): void => {
    load(node, path);
    flushSync(() => setTrail(path));
    if (!focus) return;
    const row = rowElement(columnIndex(path.length), value[path.length]);
    if (row) return row.focus();
    // Still on its way. A phone has taken the row away, so focus waits in the new level.
    const level = content.current?.querySelector<HTMLElement>('[data-cascader-wait]');
    if (phone) level?.focus();
    // Focus stays on the row here, so the wait has to be said.
    else if (level) announce(labels.loading);
    waiting.current = level ? document.activeElement : null;
  };

  // Rows that were fetched take focus, unless the person has gone somewhere else meanwhile.
  useLayoutEffect(() => {
    if (!waiting.current) return;
    if (!open || document.activeElement !== waiting.current) {
      waiting.current = null;
      return;
    }
    const row = rowElement(columnIndex(trail.length), value[trail.length]);
    if (!row) return;
    waiting.current = null;
    row.focus();
  });

  const pick = (node: CascaderNode, path: string[], byPointer: boolean): void => {
    pointer.current = byPointer;
    if (node.disabled) return;
    if (!isBranch(node)) return choose(path, true);
    if (selectable === 'any' && !phone) choose(path, false);
    enter(node, path, !byPointer || phone);
  };

  const back = (): void => {
    const from = trail.at(-1);
    flushSync(() => setTrail(trail.slice(0, -1)));
    rowElement(columnIndex(trail.length - 1), from)?.focus();
  };

  const typed = useRef({ text: '', at: 0 });
  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    const target = event.target as HTMLElement;
    if (isComposing(event) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (target.tagName === 'INPUT') {
      if (event.key === 'ArrowDown') rowElement(0, undefined)?.focus();
      else if (event.key === 'Enter' && results[0]) choose(results[0].path, true);
      else return;
      event.preventDefault();
      return;
    }
    const row = target.closest<HTMLElement>('[data-cascader-row]');
    const list = row?.parentElement;
    if (!row || !list) return;
    const rows = [...list.querySelectorAll<HTMLElement>(':scope > [data-cascader-row]:not([data-ghost])')];
    const at = rows.indexOf(row);
    const rtl = getComputedStyle(list).direction === 'rtl';
    pointer.current = false;

    const column = words.length ? undefined : columns.find((entry) => keyOf(entry.path) === list.dataset.path);
    const node = column?.nodes?.find((entry) => entry.value === row.dataset.cascaderRow);
    const path = column && node ? [...column.path, node.value] : undefined;

    const go = (next: HTMLElement | undefined): void => {
      if (!next) return;
      next.focus();
      // The column beside follows, when what is under the row is already here.
      const entry = column?.nodes?.find((item) => item.value === next.dataset.cascaderRow);
      if (column && entry && !phone) {
        const here = [...column.path, entry.value];
        setTrail(isBranch(entry) && under(entry, here) && !entry.disabled ? here : column.path);
      }
    };

    if (event.key === 'ArrowDown') go(rows[at + 1]);
    else if (event.key === 'ArrowUp') {
      if (at === 0 && searchable) content.current?.querySelector('input')?.focus();
      else go(rows[at - 1]);
    } else if (event.key === 'Home') go(rows[0]);
    else if (event.key === 'End') go(rows.at(-1));
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (node && path && isBranch(node) && !node.disabled) enter(node, path, true);
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (column?.path.length) {
        flushSync(() => setTrail(column.path.slice(0, -1)));
        rowElement(columnIndex(column.path.length - 1), column.path.at(-1))?.focus();
      }
    } else if (event.key.length === 1 && event.key !== ' ') {
      const now = event.timeStamp;
      const text = (now - typed.current.at > 500 ? '' : typed.current.text) + event.key;
      typed.current = { text, at: now };
      const compare = collator(locale, { sensitivity: 'base', usage: 'search' });
      const start = at + (text.length === 1 ? 1 : 0);
      go(
        [...rows.slice(start), ...rows.slice(0, start)].find(
          (item) => compare.compare((item.textContent ?? '').slice(0, text.length), text) === 0,
        ),
      );
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  /* A new level unfolds out of the one before it, or slides over it on a phone. */
  const seen = useRef<{ keys: Set<string>; width: number; depth: number } | null>(null);
  // Runs every time, because the list is mounted a moment after it is asked to open.
  useLayoutEffect(() => {
    const element = content.current;
    if (!open || !element) {
      seen.current = null;
      return;
    }
    const lists = [...element.querySelectorAll<HTMLElement>('[data-cascader-level]')];
    const before = seen.current;
    const depth = columns.length;
    seen.current = {
      keys: new Set(lists.map((list) => list.dataset.cascaderLevel ?? '')),
      width: element.offsetWidth,
      depth,
    };
    if (!before) return;
    const rtl = getComputedStyle(element).direction === 'rtl';
    for (const list of lists) {
      if (before.keys.has(list.dataset.cascaderLevel ?? '')) continue;
      if (phone) {
        const from = (depth < before.depth ? -1 : 1) * (rtl ? -1 : 1);
        motion(list, { translate: [`${from * 40}% 0`, '0% 0'], opacity: [0, 1] }, { spring: 'move' });
      } else if (pointer.current) {
        motion(list, { translate: ['0 -4px', '0 0'], opacity: [0, 1] }, { duration: 140 });
      }
    }
    const grown = element.offsetWidth - before.width;
    const popup = element.closest('[data-slot="popover-content"]');
    if (!phone && pointer.current && grown > 0 && popup) {
      const room = '-2.5rem';
      const hidden = rtl ? `${room} ${room} ${room} ${grown}px` : `${room} ${grown}px ${room} ${room}`;
      motion(popup, { clipPath: [`inset(${hidden} round 12px)`, `inset(${room} round 12px)`] }, { spring: 'move' });
    }
  });

  const rowStyles = cn(
    'sn-focus-inset relative flex min-h-8 w-full min-w-0 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-transparent px-2.5 py-1 text-sm outline-none select-none pointer-coarse:min-h-11', // lint-ok: outline - sn-focus-inset draws the ring
    'hover:bg-accent aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:hover:bg-transparent',
    '[:where(:not([data-gliding]))>&]:data-trail:bg-foreground [:where(:not([data-gliding]))>&]:data-trail:text-background',
    'aria-selected:font-medium forced-colors:border-[Canvas] forced-colors:data-trail:sn-loose forced-colors:aria-disabled:text-[GrayText]',
  );

  const note = (text: string, id?: string) => (
    <p id={id} className="grid h-full place-items-center p-4 text-center text-sm text-muted-foreground">
      {text}
    </p>
  );

  const list = (column: Column, index: number) => {
    const key = keyOf(column.path);
    const chosen = value.length === column.path.length + 1 && keyOf(value.slice(0, -1)) === key;
    const current = chosen ? value.at(-1) : undefined;
    const tabStop = column.nodes?.find((node) => node.value === (active[key] ?? value[index]))?.value ?? column.nodes?.[0]?.value;
    const frame = cn(
      'relative isolate flex min-w-0 flex-col overflow-y-auto overscroll-contain p-1',
      phone ? 'h-[min(24rem,55dvh)]' : 'h-64 w-48 shrink-0 border-s-2 border-background first:border-s-0',
    );
    if (!column.nodes) {
      const parent = column.parent as CascaderNode;
      return (
        <div
          key={key}
          tabIndex={-1}
          data-cascader-wait=""
          data-cascader-level={`${key}:wait`}
          className={cn('sn-focus-inset', frame)}
        >
          {failed.has(key) ? (
            <div className="grid h-full place-items-center p-2 text-center">
              <Button variant="ghost" size="sm" className="whitespace-normal" onClick={(event) => {
                  // The button is about to go, so the level holds focus until the rows are there.
                  const level = event.currentTarget.closest<HTMLElement>('[data-cascader-wait]');
                  level?.focus();
                  waiting.current = level;
                  load(parent, column.path);
                }}
              >
                {labels.failed}
              </Button>
            </div>
          ) : (
            <p className="flex min-h-8 items-center gap-2 px-2.5 text-sm text-muted-foreground">
              <Spinner label="" />
              {labels.loading}
            </p>
          )}
        </div>
      );
    }
    if (!column.nodes.length) {
      return (
        <div key={key} tabIndex={-1} data-cascader-level={key} className={cn('sn-focus-inset', frame)}>
          {note(labels.empty)}
        </div>
      );
    }
    return (
      <div
        key={key}
        role="listbox"
        aria-label={column.parent?.label ?? labels.options}
        data-cascader-level={key}
        data-cascader-column={columnIndex(index)}
        data-path={key}
        // Keeps the focus it was given while waiting: losing its `tabindex` would drop it.
        tabIndex={-1}
        className={cn('sn-focus-inset', frame)}
      >
        {column.nodes.map((node) => {
          const path = [...column.path, node.value];
          const branch = isBranch(node);
          return (
            <div
              key={node.value}
              role="option"
              aria-selected={current === node.value}
              aria-disabled={node.disabled || undefined}
              data-cascader-row={node.value}
              data-trail={!phone && trail[index] === node.value && branch ? '' : undefined}
              tabIndex={node.value === tabStop ? 0 : -1}
              onFocus={() => setActive((now) => (now[key] === node.value ? now : { ...now, [key]: node.value }))}
              onClick={(event) => {
                event.currentTarget.focus();
                pick(node, path, event.detail > 0);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  if (selectable === 'any' && branch && !node.disabled) choose(path, true);
                  else pick(node, path, false);
                }
              }}
              className={rowStyles}
            >
              <span className="min-w-0 flex-1 wrap-anywhere">{node.label}</span>
              {current === node.value ? <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-primary-ink" /> : null}
              {branch ? (
                <>
                  <span className="sr-only">, {labels.deeper}</span>
                  <Separator />
                </>
              ) : null}
            </div>
          );
        })}
        {phone ? null : <Glider match="[data-trail]" pace="quick" invert className="rounded-md [&_svg]:text-current!" />}
      </div>
    );
  };

  const resultList = (
    <div
      role={found ? 'listbox' : undefined}
      aria-label={found ? labels.search : undefined}
      data-cascader-column={found ? 0 : undefined}
      className={cn(
        'flex min-w-0 flex-col overflow-y-auto overscroll-contain p-1',
        phone ? 'h-[min(24rem,55dvh)]' : 'h-64 w-96 max-w-full',
      )}
    >
      {found
        ? results.map((result, index) => (
            <div
              key={keyOf(result.path)}
              role="option"
              aria-selected={keyOf(value) === keyOf(result.path)}
              data-cascader-row={keyOf(result.path)}
              tabIndex={index === 0 ? 0 : -1}
              onClick={() => choose(result.path, true)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                choose(result.path, true);
              }}
              className={cn(rowStyles, 'flex-wrap justify-start gap-x-1 gap-y-0')}
            >
              {result.nodes.map((node, at) => (
                <Fragment key={at}>
                  {at ? <Separator /> : null}
                  <span className="min-w-0 wrap-anywhere">{node.label}</span>
                </Fragment>
              ))}
            </div>
          ))
        : note(labels.noMatch)}
    </div>
  );

  const level = columns.at(-1) as Column;
  const body = (
    <div ref={content} data-slot="cascader-content" onKeyDown={keys} className="flex min-w-0 flex-col">
      {searchable ? (
        <>
          <div className="p-1">
            <SearchField aria-label={labels.search} placeholder={labels.search} value={query} onValueChange={setQuery} />
          </div>
          {phone ? null : <div className="sn-slice" />}
        </>
      ) : null}
      {words.length ? (
        resultList
      ) : phone ? (
        <div className="min-w-0 overflow-clip">
          {selectable === 'any' && level.parent ? (
            <div className="p-1">
              <Button variant="secondary" className="w-full" onClick={() => choose(level.path, true)}>
                {fillLabel(locale, labels.choose, { name: level.parent.label })}
              </Button>
            </div>
          ) : null}
          {list(level, columns.length - 1)}
        </div>
      ) : (
        <div className="flex max-w-[calc(var(--available-width,100vw)-2px)] min-w-0 overflow-x-auto">{columns.map(list)}</div>
      )}
    </div>
  );

  const initialFocus = (): HTMLElement | null => {
    if (searchable && !phone) return content.current?.querySelector('input') ?? null;
    const last = columns.length - 1;
    const index = phone ? last : Math.max(0, Math.min(value.length - 1, last));
    return rowElement(columnIndex(index), value[index]);
  };

  const button = (
    <FieldPrimitive.Control
      name={name}
      disabled={disabled}
      render={
        <Trigger
          {...(props as ComponentProps<'button'>)}
          ref={refs}
          sent={value.at(-1) ?? ''}
          type="button"
          data-slot="cascader-trigger"
          role="combobox"
          {...(describedBy ? { 'aria-describedby': describedBy } : null)}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
            event.preventDefault();
            setOpen(true);
          }}
          className={cn(
            'sn-well sn-focus flex h-9 w-full max-w-full min-w-0 cursor-pointer items-center gap-2 ps-3 pe-2 text-start text-sm pointer-coarse:h-11 pointer-coarse:text-base',
            'disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground data-invalid:border-destructive-edge',
            className,
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-1">
            {shownValue.length ? (
              shownValue.map((node, index) => (
                <Fragment key={index}>
                  {index ? <Separator /> : null}
                  <span dir="auto" className={cn('truncate', index === shownValue.length - 1 ? 'min-w-0 shrink' : 'min-w-0 shrink-[4]')}>
                    {node.label}
                  </span>
                </Fragment>
              ))
            ) : (
              <span className="truncate text-muted-foreground">{placeholder ?? labels.placeholder}</span>
            )}
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 text-muted-foreground [transition:rotate_var(--spring-press)] motion-reduce:transition-none',
              open && 'rotate-180',
            )}
          />
        </Trigger>
      }
    />
  );

  if (phone) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger render={button} />
        <DrawerContent initialFocus={initialFocus}>
          <DrawerHeader className="flex min-h-10 min-w-0 flex-row items-center gap-1 px-3 pe-14 pt-0 pb-1">
            {level.parent && !words.length ? (
              <Button variant="ghost" size="icon" aria-label={labels.back} onClick={back}>
                <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
              </Button>
            ) : null}
            <DrawerTitle className="min-w-0 truncate px-2.5">{level.parent?.label ?? placeholder ?? labels.placeholder}</DrawerTitle>
          </DrawerHeader>
          <DrawerBody className="p-2 last:pb-2">{body}</DrawerBody>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={button} />
      <PopoverContent
        aria-label={placeholder ?? labels.placeholder}
        align="start"
        sideOffset={6}
        initialFocus={initialFocus}
        className="w-auto p-0"
      >
        {body}
      </PopoverContent>
    </Popover>
  );
}

export { Cascader };
