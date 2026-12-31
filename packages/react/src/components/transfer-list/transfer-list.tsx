'use client';

import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, useMemo } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { glideFrom, motion, prefersReducedMotion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { Listbox, ListboxItem } from '../listbox/listbox.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { SearchField } from '../search-field/search-field.tsx';

const defaultLabels = defineLabels({
  search: 'Search {list}',
  chosen: { other: '{count} chosen' },
  add: 'Move chosen to {list}',
  addAll: 'Move all to {list}',
  moved: { other: '{count} moved to {list}' },
  results: { one: '{count} match', other: '{count} matches' },
  empty: 'Nothing here',
  noMatch: 'No matches',
});

export type TransferListLabels = typeof defaultLabels;

export interface TransferItem {
  /** Unique across both lists. */
  value: string;
  /** The name in the row. Search looks here. */
  label: string;
  /** A second line that helps to choose. */
  description?: ReactNode;
  /** Stays in the list it is in. */
  disabled?: boolean;
}

export interface TransferListProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'children'> {
  /** Everything that can be in either list. */
  items: TransferItem[];
  /** The values in the second list, in order, when you own them. */
  value?: string[];
  /**
   * The values that start in the second list.
   * @default []
   */
  defaultValue?: string[];
  /** Called with the values of the second list. */
  onValueChange?: (value: string[]) => void;
  /** The heading of the list to choose from. */
  sourceTitle: string;
  /** The heading of the list of chosen things. */
  targetTitle: string;
  /**
   * Puts a search box over each list.
   * @default true
   */
  searchable?: boolean;
  /**
   * Nothing can be moved.
   * @default false
   */
  disabled?: boolean;
  /** Sends the second list with the surrounding form, one field per value. */
  name?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<TransferListLabels>;
}

type Side = 0 | 1;

interface Snapshot {
  rect: DOMRect;
  element: HTMLElement;
  /** Whether any of it could be seen in its list. */
  seen: boolean;
}

const STAGGER = 20;
const TRAVELLERS = 6;

const rowsOf = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[data-transfer-value]')];

function inside(rect: DOMRect, box: DOMRect): boolean {
  return rect.bottom > box.top + 2 && rect.top < box.bottom - 2;
}

/**
 * A copy of the row that crosses over in the top layer, where the scrolling
 * lists cannot cut it off. The real row waits, unseen, until it lands.
 */
function fly(root: HTMLElement, row: HTMLElement, from: DOMRect, to: DOMRect, delay: number): void {
  const list = row.closest<HTMLElement>('[role="listbox"]');
  const carrier = document.createElement('div');
  carrier.setAttribute('popover', 'manual');
  carrier.setAttribute('aria-hidden', 'true');
  carrier.setAttribute('data-transfer-flight', row.dataset.transferValue ?? '');
  carrier.inert = true;
  carrier.className = 'pointer-events-none fixed m-0 overflow-visible border-0 bg-transparent p-0 text-sm text-card-foreground';
  Object.assign(carrier.style, {
    inset: 'auto',
    left: `${to.left}px`,
    top: `${to.top}px`,
    width: `${to.width}px`,
    height: `${to.height}px`,
  });
  carrier.dir = list ? getComputedStyle(list).direction : 'ltr';
  const copy = row.cloneNode(true) as HTMLElement;
  for (const node of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    for (const name of ['id', 'role', 'tabindex', 'data-slot', 'data-transfer-value', 'data-highlighted']) {
      node.removeAttribute(name);
    }
  }
  copy.classList.add('h-full', 'bg-accent', 'shadow-md');
  carrier.append(copy);
  root.append(carrier);
  carrier.showPopover?.();

  const flight = motion(
    carrier,
    { translate: [`${from.left - to.left}px ${from.top - to.top}px`, '0px 0px'] },
    { spring: 'move', delay, fill: 'backwards' },
  );
  if (!flight) {
    carrier.remove();
    return;
  }
  row.style.opacity = '0';
  // It sets down as it arrives.
  copy.animate(
    { backgroundColor: ['var(--accent)', 'transparent'], boxShadow: ['var(--shadow-md)', 'none'] },
    { duration: 120, delay: delay + Number(flight.effect?.getTiming().duration ?? 0) - 120, fill: 'both' },
  );
  const land = (): void => {
    carrier.remove();
    // A newer flight of the same row keeps it hidden.
    if (!root.querySelector(`[data-transfer-flight="${CSS.escape(row.dataset.transferValue ?? '')}"]`)) {
      row.style.opacity = '';
    }
  };
  flight.finished.then(land, land);
}

/** Two lists with things moving between them: what there is, and what you picked. */
function TransferList({
  items,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  sourceTitle,
  targetTitle,
  searchable = true,
  disabled = false,
  name,
  labels: own,
  className,
  ref,
  ...props
}: TransferListProps) {
  const labels = useLabels('transfer-list', defaultLabels, own);
  const locale = useLocale();
  const id = useId();
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [picked, setPicked] = useState<[string[], string[]]>([[], []]);
  const [query, setQuery] = useState<[string, string]>(['', '']);
  const root = useRef<HTMLDivElement | null>(null);
  const before = useRef<{ rows: Map<string, Snapshot>; moved: string[]; to: Side; focused: boolean; at: number } | null>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // A form reset puts the hidden inputs back, so the lists have to go with them.
  const initial = useRef(value);
  useEffect(() => {
    const form = root.current?.closest('form');
    if (!form) return;
    const reset = (event: Event): void => {
      if (event.defaultPrevented) return;
      setValue(initial.current);
      setPicked([[], []]);
    };
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [setValue]);

  const chosen = new Set(value);
  const byValue = new Map(items.map((item) => [item.value, item]));
  const lists: [TransferItem[], TransferItem[]] = [
    items.filter((item) => !chosen.has(item.value)),
    value.flatMap((key) => byValue.get(key) ?? []),
  ];
  const titles = [sourceTitle, targetTitle] as const;
  const match = (side: Side, text = query[side]): TransferItem[] => {
    const wanted = text.trim().toLocaleLowerCase(locale);
    return wanted ? lists[side].filter((item) => item.label.toLocaleLowerCase(locale).includes(wanted)) : lists[side];
  };
  const shown: [TransferItem[], TransferItem[]] = [match(0), match(1)];
  const movable = (side: Side): string[] => shown[side].filter((item) => !item.disabled).map((item) => item.value);
  const ready = (side: Side): string[] => {
    const set = new Set(picked[side]);
    return movable(side).filter((key) => set.has(key));
  };

  const move = (keys: string[], from: Side): void => {
    const element = root.current;
    if (disabled || !keys.length || !element) return;
    const to: Side = from === 0 ? 1 : 0;
    const rows = new Map<string, Snapshot>();
    for (const row of rowsOf(element)) {
      const key = row.dataset.transferValue ?? '';
      const list = row.closest<HTMLElement>('[role="listbox"]');
      // Something already on its way starts again from where it is.
      const flying = element.querySelector<HTMLElement>(`[data-transfer-flight="${CSS.escape(key)}"]`);
      const rect = (flying ?? row).getBoundingClientRect();
      rows.set(key, { rect, element: row, seen: Boolean(flying) || !list || inside(rect, list.getBoundingClientRect()) });
    }
    const sourceList = element.querySelector(`[data-transfer-side="${from}"] [role="listbox"]`);
    const gone = new Set(keys);
    // The place of the first row to leave, where focus goes on from.
    const options = [...(sourceList?.querySelectorAll<HTMLElement>('[data-transfer-value]:not([data-ghost])') ?? [])];
    const at = Math.max(0, options.findIndex((row) => gone.has(row.dataset.transferValue ?? '')));
    before.current = { rows, moved: keys, to, focused: Boolean(sourceList?.contains(document.activeElement)), at };
    setValue(to === 1 ? [...value, ...keys] : value.filter((key) => !gone.has(key)));
    setPicked((now) => [now[0].filter((key) => !gone.has(key)), now[1].filter((key) => !gone.has(key))]);
  };

  // Carries a move out on screen, with the names and texts of the render that has the new lists.
  const settle = useEffectEvent(() => {
    const snapshot = before.current;
    const element = root.current;
    before.current = null;
    if (!snapshot || !element) return;
    element.querySelectorAll('[data-transfer-flight]').forEach((flight) => flight.remove());
    const rows = rowsOf(element);
    for (const row of rows) row.style.opacity = '';
    const moved = new Set(snapshot.moved);
    // Said once the rows are there: a parent that owns the value may refuse the move.
    if (snapshot.moved.every((key) => chosen.has(key) === (snapshot.to === 1))) {
      announce(fillLabel(locale, labels.moved, { count: moved.size, list: titles[snapshot.to] }));
    }

    // The first one to arrive is brought into view before anything is measured.
    const list = element.querySelector<HTMLElement>(`[data-transfer-side="${snapshot.to}"] [role="listbox"]`);
    const first = rows.find((row) => moved.has(row.dataset.transferValue ?? ''));
    if (list && first) {
      const box = list.getBoundingClientRect();
      const rect = first.getBoundingClientRect();
      if (rect.bottom > box.bottom) list.scrollTop += rect.bottom - box.bottom + 4;
      else if (rect.top < box.top) list.scrollTop -= box.top - rect.top + 4;
    }

    let travelling = 0;
    for (const row of rows) {
      const key = row.dataset.transferValue ?? '';
      const old = snapshot.rows.get(key);
      if (!old) continue;
      const rect = row.getBoundingClientRect();
      if (!moved.has(key)) {
        glideFrom(row, { y: old.rect.top - rect.top }, { spring: 'move' });
        continue;
      }
      const home = row.closest<HTMLElement>('[role="listbox"]');
      const visible = old.seen && home && inside(rect, home.getBoundingClientRect());
      if (visible && travelling < TRAVELLERS && !prefersReducedMotion()) {
        fly(element, row, old.rect, rect, travelling * STAGGER);
        travelling += 1;
      } else {
        motion(row, { opacity: [0, 1] }, { duration: 160 });
      }
    }

    // The row with focus has left, so focus stays in the list it was in.
    if (snapshot.focused) {
      const source = element.querySelector<HTMLElement>(`[data-transfer-side="${snapshot.to === 0 ? 1 : 0}"] [role="listbox"]`);
      const options = [...(source?.querySelectorAll<HTMLElement>('[role="option"]:not([data-ghost])') ?? [])];
      const open = (row: HTMLElement): boolean => !row.hasAttribute('data-disabled') && row.getAttribute('aria-disabled') !== 'true';
      (options.slice(snapshot.at).find(open) ?? options.slice(0, snapshot.at).findLast(open) ?? source)?.focus();
    }
  });
  const order = value.join('\n');
  useLayoutEffect(() => settle(), [order]);

  const keys = (event: KeyboardEvent<HTMLDivElement>, side: Side): void => {
    if (isComposing(event) || event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    event.stopPropagation();
    const focused = (event.target as HTMLElement).closest<HTMLElement>('[data-transfer-value]')?.dataset.transferValue;
    const set = ready(side);
    move(set.length ? set : movable(side).filter((key) => key === focused), side);
  };

  const panel = (side: Side) => {
    const title = titles[side];
    const count = ready(side).length;
    const titleId = `${id}-title-${side}`;
    const emptyId = `${id}-empty-${side}`;
    const empty = !shown[side].length;
    return (
      <div data-slot="transfer-list-panel" data-transfer-side={side} className="grid min-w-0 content-start gap-2">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span id={titleId} className="min-w-0 truncate font-medium">
            {title}
          </span>
          <span className="rounded-md bg-block px-1.5 text-xs leading-5 font-medium text-muted-foreground">
            <NumberTicker value={lists[side].length} />
          </span>
          <span
            data-slot="transfer-list-chosen"
            className={cn(
              'ms-auto shrink-0 text-xs text-muted-foreground transition-opacity duration-120',
              !count && 'opacity-0',
            )}
          >
            {count ? fillLabel(locale, labels.chosen, { count }) : null}
          </span>
        </div>
        <div className="sn-cut-y min-w-0">
          {searchable ? (
            <SearchField
              aria-label={fillLabel(locale, labels.search, { list: title })}
              placeholder={fillLabel(locale, labels.search, { list: title })}
              value={query[side]}
              onValueChange={(next) => {
                setQuery((now) => (side === 0 ? [next, now[1]] : [now[0], next]));
                if (!next.trim()) return;
                const count = match(side, next).length;
                announce(count ? fillLabel(locale, labels.results, { count }) : labels.noMatch);
              }}
              disabled={disabled}
              className="rounded-t-xl rounded-b-cut"
            />
          ) : null}
          <div className="relative min-w-0" onKeyDownCapture={(event) => keys(event, side)}>
            <Listbox<string, true>
              multiple
              disabled={disabled}
              value={picked[side]}
              onValueChange={(next) => setPicked((now) => (side === 0 ? [next, now[1]] : [now[0], next]))}
              aria-labelledby={titleId}
              aria-describedby={empty ? emptyId : undefined}
              className={cn('h-60 max-h-none', searchable && 'rounded-t-cut')}
            >
              {shown[side].map((item) => (
                <ListboxItem
                  key={item.value}
                  value={item.value}
                  label={item.label}
                  disabled={item.disabled}
                  description={item.description}
                  data-transfer-value={item.value}
                  onDoubleClick={() => {
                    if (!item.disabled) move([item.value], side);
                  }}
                >
                  <span className="min-w-0 truncate">{item.label}</span>
                </ListboxItem>
              ))}
            </Listbox>
            {empty ? (
              <p
                id={emptyId}
                className="pointer-events-none absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted-foreground"
              >
                {lists[side].length ? labels.noMatch : labels.empty}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  // Right on a wide screen, down when the lists are stacked.
  const turn = 'rotate-90 @xl:rotate-0 @xl:rtl:-scale-x-100';
  const button = (from: Side, all: boolean) => {
    const to: Side = from === 0 ? 1 : 0;
    const set = all ? movable(from) : ready(from);
    const Icon = from === 0 ? (all ? ChevronsRightIcon : ChevronRightIcon) : all ? ChevronsLeftIcon : ChevronLeftIcon;
    return (
      <Button
        variant="secondary"
        size="icon"
        aria-label={fillLabel(locale, all ? labels.addAll : labels.add, { list: titles[to] })}
        disabled={disabled || !set.length}
        focusableWhenDisabled
        onClick={() => move(set, from)}
        className="pointer-coarse:size-11"
      >
        <Icon aria-hidden="true" className={turn} />
      </Button>
    );
  };

  const bothRefs = useMemo(() => mergeRefs(root, ref), [ref]);
  return (
    <div
      ref={bothRefs}
      data-slot="transfer-list"
      className={cn('@container w-full min-w-0', className)}
      {...props}
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-center gap-3 @xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        {panel(0)}
        <div
          data-slot="transfer-list-actions"
          className="justify-self-center @max-xl:sn-cut-x @xl:mt-7 @xl:sn-cut-y"
        >
          {button(0, true)}
          {button(0, false)}
          {button(1, false)}
          {button(1, true)}
        </div>
        {panel(1)}
      </div>
      {name && !disabled ? value.map((key) => <input key={key} type="hidden" name={name} value={key} />) : null}
    </div>
  );
}

export { TransferList };
