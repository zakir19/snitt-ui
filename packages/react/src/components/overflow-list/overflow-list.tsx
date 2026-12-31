'use client';

import { EllipsisIcon } from 'lucide-react';
import { Children, createContext, isValidElement, use, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactElement, type ReactNode, useMemo } from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { glideFrom, motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';

const defaultLabels = defineLabels({ more: { other: '{count} more' } });

export type OverflowListLabels = typeof defaultLabels;
export type OverflowCollapse = 'end' | 'start' | 'middle';

interface ItemState {
  hidden: boolean;
  list: boolean;
}

const ItemContext = createContext<ItemState>({ hidden: false, list: false });
const CountContext = createContext(0);

export interface OverflowListItemProps extends ComponentProps<'div'> {
  /**
   * What stands for this item in the menu, usually a `DropdownMenuItem` or a
   * `DropdownMenuLinkItem`. Leave it out when the item is only text or a tag.
   */
  menu?: ReactNode;
}

/** One thing in the row. It moves into the menu when there is no room for it. */
function OverflowListItem({ menu: _menu, className, ...props }: OverflowListItemProps) {
  const { hidden, list } = use(ItemContext);
  return (
    <div
      role={list ? 'listitem' : undefined}
      data-slot="overflow-list-item"
      data-overflow-item=""
      data-overflowed={hidden ? '' : undefined}
      aria-hidden={hidden || undefined}
      inert={hidden}
      className={cn(
        'flex shrink-0 items-center gap-1 whitespace-nowrap data-overflowed:invisible data-overflowed:absolute data-overflowed:inset-s-0 data-overflowed:top-0 data-overflowed:w-max',
        className,
      )}
      {...props}
    />
  );
}

export interface OverflowListCountProps extends Omit<ComponentProps<typeof NumberTicker>, 'value'> {}

/** How many items are in the menu. Put it inside your own `more` button. */
function OverflowListCount(props: OverflowListCountProps) {
  return <NumberTicker value={use(CountContext)} format={{ signDisplay: 'always' }} {...props} />;
}

export interface OverflowListProps extends ComponentProps<'div'> {
  /**
   * Which items leave first. `middle` keeps the first and the last, for a trail
   * of pages.
   * @default 'end'
   */
  collapse?: OverflowCollapse;
  /** Your own button for the menu, such as one that shows `OverflowListCount`. */
  more?: ReactElement;
  /** Called with the number of items in the menu. */
  onOverflowChange?: (count: number) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<OverflowListLabels>;
}

/** The width in the layout. A measured box would be off inside something that is scaling in. */
const outer = (element: HTMLElement): number => {
  const style = getComputedStyle(element);
  const sum = (...values: string[]): number => values.reduce((total, value) => total + (parseFloat(value) || 0), 0);
  const inner =
    style.boxSizing === 'border-box'
      ? 0
      : sum(style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth);
  return sum(style.width, style.marginLeft, style.marginRight) + inner;
};

/** Which items have to go, for this much room. */
function fit(widths: number[], more: number, gap: number, room: number, collapse: OverflowCollapse): number[] {
  const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
  if (total <= room + 0.5) return [];
  const all = widths.map((_, index) => index);
  const last = widths.length - 1;
  let order = all;
  let kept = new Set<number>();
  let left = room - more;
  if (collapse === 'start') order = [...all].reverse();
  if (collapse === 'middle') {
    // The ends stay, whatever the room.
    kept = new Set([0, last]);
    for (const index of kept) left -= (widths[index] ?? 0) + gap;
    order = all.slice(1, -1).reverse();
  }
  for (const index of order) {
    const need = (widths[index] ?? 0) + gap;
    if (need > left + 0.5) break;
    left -= need;
    kept.add(index);
  }
  return all.filter((index) => !kept.has(index));
}

/** Shows as many items as fit on one line, and puts the rest in a menu. */
function OverflowList({
  collapse = 'end',
  more,
  onOverflowChange,
  labels: own,
  className,
  style,
  children,
  role,
  ref,
  ...props
}: OverflowListProps) {
  const labels = useLabels('overflow-list', defaultLabels, own);
  const locale = useLocale();
  const items = Children.toArray(children).filter(isValidElement<OverflowListItemProps>);
  const [layout, setLayout] = useState<{ hidden: number[]; natural: number | null }>({ hidden: [], natural: null });
  const root = useRef<HTMLDivElement | null>(null);
  const hidden = new Set(layout.hidden.filter((index) => index < items.length));
  const count = hidden.size;

  const measure = (): void => {
    const element = root.current;
    if (!element) return;
    const parts = [...element.querySelectorAll<HTMLElement>(':scope > [data-overflow-item]')];
    const button = element.querySelector<HTMLElement>(':scope > [data-slot="overflow-list-more"]');
    if (!button || !element.clientWidth) return;
    const style = getComputedStyle(element);
    const room = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const gap = parseFloat(style.columnGap) || 0;
    // Read them at their full width, also the ones that are allowed to give.
    for (const part of parts) part.style.flexShrink = '0';
    const widths = parts.map(outer);
    for (const part of parts) part.style.flexShrink = '';
    const next = fit(widths, outer(button), gap, room, collapse);
    const natural = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
    setLayout((now) =>
      now.natural !== null && Math.abs(now.natural - natural) < 0.5 && now.hidden.join() === next.join()
        ? now
        : { hidden: next, natural },
    );
  };
  const latest = useRef(measure);
  // Before paint, so that nothing is ever seen in the wrong place.
  useLayoutEffect(() => {
    latest.current = measure;
    measure();
  });
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const size = new ResizeObserver(() => latest.current());
    size.observe(element);
    for (const child of element.children) size.observe(child);
    return () => size.disconnect();
  }, [items.length, collapse]);

  /* The button moves along, and an item that comes back grows out of its place. */
  const last = useRef<{ left: number; hidden: Set<number> } | null>(null);
  const signature = [...hidden].join();
  useLayoutEffect(() => {
    const element = root.current;
    const button = element?.querySelector<HTMLElement>(':scope > [data-slot="overflow-list-more"]');
    if (!element || !button || layout.natural === null) return;
    // Read from the signature, which is what this runs for.
    const gone = new Set(signature ? signature.split(',').map(Number) : []);
    const before = last.current;
    last.current = { left: button.offsetLeft, hidden: gone };
    if (!before) return;
    const parts = element.querySelectorAll<HTMLElement>(':scope > [data-overflow-item]');
    parts.forEach((part, index) => {
      if (before.hidden.has(index) && !gone.has(index)) {
        motion(part, { opacity: [0, 1], scale: ['0.92', '1'] }, { spring: 'pop' });
      }
    });
    if (gone.size && before.hidden.size) glideFrom(button, { x: before.left - button.offsetLeft }, { spring: 'press' });
    else if (gone.size) motion(button, { opacity: [0, 1], scale: ['0.92', '1'] }, { spring: 'pop' });
    // Focus on something that has left goes to where it went.
    const active = document.activeElement;
    if (active?.closest('[data-overflowed]') && element.contains(active)) button.querySelector('button')?.focus();
  }, [signature, layout.natural]);

  const lost = useRef(false);
  const [, setLost] = useState(0);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    // An item turning inert drops focus before anyone can ask where it was.
    const out = (event: FocusEvent): void => {
      const from = event.target as Element;
      // The menu button leaves too, once there is room for everything.
      if (!event.relatedTarget && from.closest('[data-overflowed], [data-slot="overflow-list-more"][inert]')) {
        lost.current = true;
        setLost((now) => now + 1);
      }
    };
    element.addEventListener('focusout', out);
    return () => element.removeEventListener('focusout', out);
  }, []);
  useEffect(() => {
    if (!lost.current) return;
    lost.current = false;
    const element = root.current;
    const button = element?.querySelector<HTMLElement>(':scope > [data-slot="overflow-list-more"]:not([inert]) button');
    // Without the button, the item that was nearest to it takes over.
    const items = [
      ...(element?.querySelectorAll<HTMLElement>(':scope > [data-overflow-item] :is(button, a[href], input, select, textarea, [tabindex])') ?? []),
    ];
    (button ?? items.at(collapse === 'end' ? -1 : 0))?.focus();
  });

  const changed = useRef(onOverflowChange);
  useEffect(() => {
    changed.current = onOverflowChange;
  });
  useEffect(() => {
    if (layout.natural !== null) changed.current?.(count);
  }, [count, layout.natural]);

  const list = role === 'list';
  const wrapped = items.map((item, index) => (
    <ItemContext key={item.key} value={{ hidden: hidden.has(index), list }}>
      {item}
    </ItemContext>
  ));
  const button = (
    <div
      key="more"
      role={list ? 'listitem' : undefined}
      data-slot="overflow-list-more"
      aria-hidden={!count || undefined}
      inert={!count}
      className={cn('flex shrink-0 items-center', !count && 'invisible absolute inset-s-0 top-0 w-max')}
    >
      <CountContext value={count}>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={fillLabel(locale, labels.more, { count })}
            render={
              more ?? (
                <Button variant="ghost" size="icon-sm">
                  <EllipsisIcon aria-hidden="true" />
                </Button>
              )
            }
          />
          <DropdownMenuContent align={collapse === 'end' ? 'end' : 'start'}>
            {items.map((item, index) =>
              hidden.has(index) ? (
                <ItemContext key={item.key} value={{ hidden: false, list: false }}>
                  {item.props.menu ?? <DropdownMenuItem>{item.props.children}</DropdownMenuItem>}
                </ItemContext>
              ) : null,
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </CountContext>
    </div>
  );
  wrapped.splice(collapse === 'end' ? wrapped.length : collapse === 'start' ? 0 : 1, 0, button);

  const bothRefs = useMemo(() => mergeRefs(root, ref), [ref]);
  return (
    <div
      ref={bothRefs}
      role={role}
      data-slot="overflow-list"
      // Its own width never depends on what it has put away, or it would keep shrinking.
      style={
        layout.natural === null
          ? style
          : { contain: 'inline-size', containIntrinsicInlineSize: `${layout.natural}px`, ...style }
      }
      className={cn(
        'relative flex w-full min-w-0 flex-nowrap items-center gap-1',
        // Clipped only until it has measured: afterwards it all fits, and focus rings stay whole.
        layout.natural === null && 'overflow-hidden',
        collapse === 'middle' && '[&>[data-overflow-item]:last-child]:min-w-0 [&>[data-overflow-item]:last-child]:shrink',
        className,
      )}
      {...props}
    >
      {wrapped}
    </div>
  );
}

export { OverflowList, OverflowListCount, OverflowListItem };
