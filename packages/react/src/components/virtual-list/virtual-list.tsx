'use client';

import { defaultRangeExtractor, useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDownIcon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type UIEvent,
} from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({ latest: 'Jump to latest', new: { one: '{count} new', other: '{count} new' } });

export type VirtualListLabels = typeof defaultLabels;

/** How close to an edge counts as being there, in pixels. */
const NEAR = 40;
const HEADING = 32;

export interface VirtualListActions {
  /** Brings the item at this place in `items` into view. */
  scrollToIndex: (index: number, options?: { align?: 'start' | 'center' | 'end' | 'auto'; behavior?: 'auto' | 'smooth' }) => void;
  /** Goes to the last item. */
  scrollToEnd: () => void;
}

export interface VirtualListProps<T> extends Omit<ComponentProps<'div'>, 'children' | 'className'> {
  /** Everything in the list. Only what is near the view is put on the page. */
  items: readonly T[];
  /** Draws one item. */
  children: (item: T, index: number) => ReactNode;
  /**
   * An id that stays with the item. Needed to stay in place when items are added
   * above. The position by default.
   */
  getKey?: (item: T, index: number) => string | number;
  /** The height of every item in pixels, when they are all the same. They are not measured then. */
  itemSize?: number;
  /**
   * A first guess at an item's height, used until it has been measured.
   * @default 44
   */
  estimateSize?: number;
  /** The name of the group an item is in. Items of one group have to be next to each other. */
  groupBy?: (item: T) => string;
  /**
   * Starts at the last item and stays there as new ones arrive, as long as the
   * end is in view. Scrolled away, a button leads back.
   * @default false
   */
  follow?: boolean;
  /** Called when the start comes into view, to load older items. */
  onStartReached?: () => void;
  /** Called when the end comes into view, to load more. */
  onEndReached?: () => void;
  /** Shown when there are no items. */
  empty?: ReactNode;
  /** Scrolls from your own code. */
  actionsRef?: Ref<VirtualListActions>;
  /** Replaces the built-in texts. `new` takes plural forms with `{count}` in them. */
  labels?: Partial<VirtualListLabels>;
  /** Give it a height here, such as `h-80`. @default 'h-96' */
  className?: string;
}

type Entry<T> = { key: string; group: string; item?: undefined; index?: undefined } | { key: string; group?: undefined; item: T; index: number };

/**
 * A long list that only draws what you can see, with sticky group headings,
 * keyboard support and a way to follow the newest item.
 */
function VirtualList<T>({
  items,
  children,
  getKey,
  itemSize,
  estimateSize = 44,
  groupBy,
  follow = false,
  onStartReached,
  onEndReached,
  empty,
  actionsRef,
  labels: own,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  onScroll: onViewportScroll,
  ...props
}: VirtualListProps<T>) {
  const labels = useLabels('virtual-list', defaultLabels, own);
  const locale = useLocale();

  const entries = useMemo(() => {
    const list: Entry<T>[] = [];
    let group: string | undefined;
    items.forEach((item, index) => {
      const next = groupBy?.(item);
      if (next !== undefined && next !== group) {
        group = next;
        list.push({ key: `group:${next}`, group: next });
      }
      list.push({ key: String(getKey ? getKey(item, index) : index), item, index });
    });
    return list;
  }, [items, getKey, groupBy]);

  const headings = useMemo(() => entries.flatMap((entry, at) => (entry.group === undefined ? [] : [at])), [entries]);
  /** Where each item sits among the entries, headings not counted. */
  const places = useMemo(() => entries.flatMap((entry, at) => (entry.group === undefined ? [at] : [])), [entries]);

  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>();
  const activeAt = active === undefined ? -1 : entries.findIndex((entry) => entry.key === active);
  // Without a choice yet, Tab lands on the newest when following and on the first otherwise.
  const tabAt = activeAt >= 0 ? activeAt : (follow ? places.at(-1) : places[0]) ?? -1;

  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scroller.current,
    getItemKey: useCallback((at: number) => entries[at]?.key ?? at, [entries]),
    estimateSize: (at) => (entries[at]?.group !== undefined ? HEADING : (itemSize ?? estimateSize)),
    overscan: 6,
    // Keeps what you are reading still when items arrive above it or change height.
    anchorTo: 'end',
    followOnAppend: follow,
    scrollEndThreshold: NEAR,
    scrollPaddingStart: groupBy ? HEADING : 0,
    // Lets the server draw the first screen.
    initialRect: { width: 0, height: 480 },
    rangeExtractor: (range) => {
      const shown = defaultRangeExtractor(range);
      // The item that Tab reaches, or that has focus, stays on the page however far you scroll.
      if (tabAt >= 0 && !shown.includes(tabAt)) shown.push(tabAt);
      return shown.sort((a, b) => a - b);
    },
  });

  const shown = virtualizer.getVirtualItems();
  const size = virtualizer.getTotalSize();

  /* ---------------------------------------------------------------- the end */

  const lastKey = entries.at(-1)?.key;
  const [away, setAway] = useState(false);
  /** The last item people had in view, to count what came after it. */
  const [seen, setSeen] = useState(lastKey);
  if (!away && seen !== lastKey) setSeen(lastKey);
  const seenAt = away ? entries.findLastIndex((entry) => entry.key === seen) : -1;
  const fresh = seenAt < 0 ? 0 : entries.slice(seenAt + 1).filter((entry) => entry.group === undefined).length;
  const newText = fillLabel(locale, labels.new, { count: fresh });

  useEffect(() => {
    prepareAnnouncer();
  }, []);
  useEffect(() => {
    if (follow && fresh > 0) announce(newText);
  }, [follow, fresh, newText]);

  /* ----------------------------------------------------------------- scroll */

  // A heading that is holding on at the top comes loose from the rows: it rounds and takes a tint.
  const mark = (): void => {
    const view = scroller.current;
    if (!view) return;
    for (const group of view.querySelectorAll<HTMLElement>('[data-slot=virtual-list-group]')) {
      group.toggleAttribute('data-stuck', view.scrollTop > group.offsetTop + 1);
    }
  };

  const onScroll = (event: UIEvent<HTMLDivElement>): void => {
    onViewportScroll?.(event);
    mark();
    const view = scroller.current;
    // Read from the box: the virtualizer may not have heard of this scroll yet.
    if (follow && view) setAway(view.scrollHeight - view.scrollTop - view.clientHeight > NEAR);
  };

  const started = useRef(false);
  useLayoutEffect(() => {
    if (started.current || !follow || !entries.length) return;
    started.current = true;
    virtualizer.scrollToEnd();
  }, [follow, entries.length, virtualizer]);

  useImperativeHandle(actionsRef, () => ({
    scrollToIndex: (index, options) => {
      const at = places[index];
      if (at !== undefined) virtualizer.scrollToIndex(at, options);
    },
    scrollToEnd: () => virtualizer.scrollToEnd(),
  }));

  const first = shown.find((row) => row.end > (virtualizer.scrollOffset ?? 0));
  const last = shown.at(-1);
  const viewEnd = (virtualizer.scrollOffset ?? 0) + (virtualizer.scrollRect?.height ?? 0);
  const atStart = Boolean(virtualizer.scrollRect) && first?.index === 0;
  const atEnd = Boolean(virtualizer.scrollRect) && last?.index === entries.length - 1 && last.start < viewEnd;
  // Once for each edge item, so a load that brings nothing is not asked for again and again.
  const askedStart = useRef<string>(undefined);
  const askedEnd = useRef<string>(undefined);
  useEffect(() => {
    const key = entries[places[0] ?? -1]?.key;
    // Asked of the box too: while a following list opens, the virtualizer still thinks it is at the top.
    if (!onStartReached || !atStart || (scroller.current?.scrollTop ?? 0) > NEAR || askedStart.current === key) return;
    askedStart.current = key;
    onStartReached();
  }, [atStart, entries, places, onStartReached]);
  useEffect(() => {
    if (!onEndReached || !atEnd || askedEnd.current === lastKey) return;
    askedEnd.current = lastKey;
    onEndReached();
  }, [atEnd, lastKey, onEndReached]);

  /* ----------------------------------------------------------------- motion */

  // An item that arrives in view fades in where it lands. Recycled rows never animate.
  const known = useRef<Set<string> | null>(null);
  const keyed = Boolean(getKey);
  useLayoutEffect(() => {
    const before = known.current;
    known.current = new Set(entries.map((entry) => entry.key));
    mark();
    if (!before?.size || !keyed) return;
    for (const row of scroller.current?.querySelectorAll<HTMLElement>('[data-key]') ?? []) {
      if (!before.has(row.dataset.key!)) motion(row, { opacity: [0, 1] }, { duration: 140 });
    }
  }, [entries, keyed]);

  /* --------------------------------------------------------------- keyboard */

  const focusNext = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (focusNext.current === null) return;
    const row = scroller.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(focusNext.current)}"]`);
    if (!row) return;
    focusNext.current = null;
    row.focus({ preventScroll: true });
  });

  const go = (place: number): void => {
    const at = places[Math.max(0, Math.min(places.length - 1, place))];
    if (at === undefined) return;
    const key = entries[at]!.key;
    virtualizer.scrollToIndex(at, { align: 'auto' });
    setActive(key);
    focusNext.current = key;
    scroller.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    // Only on an item itself: keys inside its buttons and fields are theirs.
    const target = event.target as HTMLElement;
    if (event.defaultPrevented || isComposing(event) || target.dataset.slot !== 'virtual-list-item') return;
    const place = Number(target.dataset.place);
    const view = scroller.current!;
    const page = Math.max(1, Math.floor(view.clientHeight / (itemSize ?? estimateSize)) - 1);
    const to = {
      ArrowUp: place - 1,
      ArrowDown: place + 1,
      PageUp: place - page,
      PageDown: place + page,
      Home: 0,
      End: places.length - 1,
    }[event.key];
    if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    go(to);
  };

  const jump = (): void => {
    setAway(false);
    // The button is about to leave, so focus moves to where it leads.
    go(places.length - 1);
    virtualizer.scrollToEnd();
  };

  // A button that leaves while it has focus hands it to the item it led to.
  const button = useRef<HTMLButtonElement>(null);
  const handOver = useEffectEvent(() => go(places.length - 1));
  useLayoutEffect(() => {
    if (!away && document.activeElement === button.current) handOver();
  }, [away]);

  // Each item is described by its group. The headings on screen are only for the eye.
  const id = useId();
  let group = -1;
  const groupOf = entries.map((entry) => (entry.group === undefined ? group : ++group));

  /* ----------------------------------------------------------------- render */

  return (
    <div data-slot="virtual-list" className={cn('relative flex h-96 w-full min-w-0 flex-col text-sm text-foreground', className)} {...props}>
      {entries.length === 0 ? (
        // With no list to carry it, the box keeps the name.
        <div
          role={ariaLabel || ariaLabelledby ? 'group' : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          data-slot="virtual-list-empty"
          className="m-auto text-center text-muted-foreground"
        >
          {empty}
        </div>
      ) : (
        <div
          ref={scroller}
          data-slot="virtual-list-viewport"
          onScroll={onScroll}
          className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto rounded-lg [overflow-anchor:none]"
        >
          <div
            role="list"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            data-slot="virtual-list-content"
            className="relative w-full"
            style={{ height: size }}
            onKeyDown={onKeyDown}
          >
            {shown.map((row) => {
              const entry = entries[row.index];
              if (!entry || entry.group !== undefined) return null;
              const place = entry.index;
              return (
                <div
                  key={entry.key}
                  role="listitem"
                  ref={itemSize === undefined ? virtualizer.measureElement : undefined}
                  data-index={row.index}
                  data-place={place}
                  data-key={entry.key}
                  data-slot="virtual-list-item"
                  aria-setsize={items.length}
                  aria-posinset={place + 1}
                  aria-describedby={groupBy ? `${id}-${groupOf[row.index]}` : undefined}
                  tabIndex={row.index === tabAt ? 0 : -1}
                  onFocus={() => setActive(entry.key)}
                  className="sn-focus-inset absolute inset-x-0 rounded-lg wrap-anywhere"
                  style={{ top: row.start, height: itemSize }}
                >
                  {children(entry.item as T, place)}
                </div>
              );
            })}
          </div>
          {headings.map((at, order) => (
            <span key={entries[at]!.key} id={`${id}-${order}`} hidden>
              {entries[at]!.group}
            </span>
          ))}
          {/* Each heading lives in a box as tall as its group, so the next group pushes it away. */}
          {headings.map((at, order) => {
            const next = headings[order + 1];
            const top = virtualizer.measurementsCache[at]?.start ?? 0;
            const end = next === undefined ? size : (virtualizer.measurementsCache[next]?.start ?? size);
            const range = virtualizer.range;
            if (range && ((next !== undefined && next < range.startIndex - 6) || at > range.endIndex + 6)) return null;
            return (
              <div
                key={entries[at]!.key}
                data-slot="virtual-list-group"
                aria-hidden="true"
                className="group/heading pointer-events-none absolute inset-x-0"
                style={{ top, height: end - top }}
              >
                <div data-slot="virtual-list-heading" className="sticky top-0 h-8 bg-(--table-backdrop,var(--background))">
                  <div
                    role="presentation"
                    className="flex h-full items-center rounded-none border border-transparent px-3 text-xs font-medium text-muted-foreground transition-[border-radius,background-color,color] duration-150 group-data-stuck/heading:rounded-lg group-data-stuck/heading:bg-muted group-data-stuck/heading:text-foreground"
                  >
                    <span className="truncate">{entries[at]!.group}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {follow ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <button
            ref={button}
            type="button"
            data-slot="virtual-list-latest"
            data-hidden={away ? undefined : ''}
            onClick={jump}
            className={cn(
              'sn-focus sn-press pointer-events-auto flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-transparent bg-foreground px-3.5 text-sm font-medium text-background shadow-lg select-none pointer-coarse:h-11',
              '[transition:translate_var(--spring-press),opacity_180ms,visibility_180ms,scale_var(--spring-press)]',
              'data-hidden:invisible data-hidden:translate-y-2 data-hidden:opacity-0 data-hidden:[transition:translate_110ms_var(--ease-snap),opacity_110ms,visibility_110ms]',
              'motion-reduce:translate-y-0!',
            )}
          >
            <ArrowDownIcon aria-hidden="true" className="size-4" />
            {fresh > 0 ? <span className="tabular-nums">{newText}</span> : labels.latest}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export { VirtualList };
