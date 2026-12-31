'use client';

import { ArrowDownIcon, ArrowDownToLineIcon, ArrowUpIcon, ArrowUpToLineIcon, EllipsisIcon, GripVerticalIcon } from 'lucide-react';
import { createContext, use, useId, useLayoutEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import {
  useSortableEngine,
  type SortableEngine,
  type SortableMessages,
  type SortableMove,
  type SortableOrientation,
} from './use-sortable.ts';

const defaultLabels = defineLabels({
  handle: 'Reorder {name}',
  help: 'Press Space to pick up, the arrow keys to move, Space to drop and Escape to cancel.',
  menu: 'Actions for {name}',
  top: 'Move to top',
  up: 'Move up',
  down: 'Move down',
  bottom: 'Move to bottom',
  picked: '{name} picked up, position {position} of {count}',
  moved: '{name}, moved to position {position} of {count}',
  dropped: '{name} dropped at position {position} of {count}',
  cancelled: 'Cancelled. {name} is back at position {position} of {count}',
});

export type SortableLabels = typeof defaultLabels;

interface SortableContextValue {
  engine: SortableEngine;
  labels: SortableLabels;
  help: string;
  orientation: SortableOrientation;
}

const SortableContext = createContext<SortableContextValue | null>(null);

interface SortableItemContextValue {
  value: string;
  label: string;
  disabled: boolean;
  hold: () => () => void;
}

const SortableItemContext = createContext<SortableItemContextValue | null>(null);

function useSortableContext(): SortableContextValue {
  const context = use(SortableContext);
  if (!context) throw new Error('Put this part inside <Sortable>.');
  return context;
}

function useItemContext(): SortableItemContextValue {
  const context = use(SortableItemContext);
  if (!context) throw new Error('Put this part inside <SortableItem>.');
  return context;
}

/** The order after a move, for the array you keep your items in. */
function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

const layouts: Record<SortableOrientation, string> = {
  // One block, cut between the rows. While something is held, the corners follow
  // what you see, not what is still in the page.
  vertical: 'sn-cut-y',
  horizontal: 'flex gap-2 overflow-x-auto',
  grid: 'grid grid-cols-[repeat(auto-fill,minmax(min(8rem,100%),1fr))] gap-2',
};

export interface SortableProps extends Omit<ComponentProps<'ul'>, 'onDrop'> {
  /**
   * Called with every item's `value` in the new order, and what moved. Keep
   * your items in that order, or nothing moves.
   */
  onReorder: (order: string[], move: SortableMove) => void;
  /**
   * A column, a row or a wrapping grid of items of one size.
   * @default 'vertical'
   */
  orientation?: SortableOrientation;
  /** Replaces the built-in texts. */
  labels?: Partial<SortableLabels>;
}

/** A list people put in their own order, by dragging or with the keyboard. */
function Sortable({ onReorder, orientation = 'vertical', labels: own, className, children, ref, ...props }: SortableProps) {
  const labels = useLabels('sortable', defaultLabels, own);
  const locale = useLocale();
  const help = useId();
  const [element, setElement] = useState<HTMLUListElement | null>(null);

  const messages = useMemo<SortableMessages>(() => {
    const tell =
      (text: SortableLabels['moved']): SortableMessages['moved'] =>
      ({ name, position, count }) =>
        fillLabel(locale, text, { name, position, count });
    return {
      picked: tell(labels.picked),
      moved: tell(labels.moved),
      dropped: tell(labels.dropped),
      cancelled: tell(labels.cancelled),
    };
  }, [labels, locale]);

  const engine = useSortableEngine({
    orientation,
    messages,
    onMove: (move) => {
      const order = [...(element?.querySelectorAll<HTMLElement>(':scope > [data-sortable-item]:not([data-ghost])') ?? [])].map(
        (item) => item.dataset.sortableItem ?? '',
      );
      onReorder(moveItem(order, move.from.index, move.to.index), move);
    },
  });

  const list = engine.list('list');
  const attach = useMemo(() => mergeRefs<HTMLUListElement>(setElement, list, ref), [list, ref]);

  const context = useMemo(() => ({ engine, labels, help, orientation }), [engine, labels, help, orientation]);

  return (
    <SortableContext value={context}>
      <ul
        ref={attach}
        data-slot="sortable"
        data-orientation={orientation}
        className={cn('relative isolate min-w-0', layouts[orientation], className)}
        {...props}
      >
        {children}
      </ul>
      <span id={help} hidden>
        {labels.help}
      </span>
    </SortableContext>
  );
}

const INTERACTIVE = 'a, button, input, textarea, select, label, [contenteditable="true"], [role="menuitem"]';

export interface SortableItemProps extends Omit<ComponentProps<'li'>, 'value'> {
  /** Tells the items apart. It is what `onReorder` gives back. */
  value: string;
  /** What the item is called, for the handle, the menu and screen readers. */
  label: string;
  /**
   * Cannot be picked up. Others can still move past it.
   * @default false
   */
  disabled?: boolean;
}

/** One item. Without a `SortableHandle` in it, the whole item is picked up. */
function SortableItem({ value, label, disabled = false, className, children, onPointerDown, onKeyDown, onBlur, ...props }: SortableItemProps) {
  const { engine, help, orientation } = useSortableContext();
  const [handles, setHandles] = useState(0);
  const context = useMemo(
    () => ({
      value,
      label,
      disabled,
      hold: () => {
        setHandles((count) => count + 1);
        return () => setHandles((count) => count - 1);
      },
    }),
    [value, label, disabled],
  );
  const whole = handles === 0;

  return (
    <SortableItemContext value={context}>
      <li
        data-slot="sortable-item"
        data-sortable-item={value}
        data-sortable-label={label}
        data-disabled={disabled ? '' : undefined}
        tabIndex={whole && !disabled ? 0 : undefined}
        aria-describedby={whole && !disabled ? help : undefined}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (!whole || event.defaultPrevented) return;
          const control = (event.target as Element).closest(INTERACTIVE);
          if (control && control !== event.currentTarget && event.currentTarget.contains(control)) return;
          engine.pointerDown(event.nativeEvent, value, { fromHandle: false });
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (whole && event.target === event.currentTarget && !event.defaultPrevented) engine.keyDown(event, value);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (whole && event.target === event.currentTarget) engine.blur(value);
        }}
        className={cn(
          'sn-focus-inset relative flex min-w-0 items-center gap-2 rounded-lg border border-transparent bg-block p-1.5 text-sm text-secondary-foreground select-none [-webkit-touch-callout:none]',
          'min-h-11 [transition:border-radius_160ms_ease] data-disabled:text-muted-foreground',
          whole && 'px-3',
          whole && !disabled && 'cursor-grab [[data-sorting]_&]:cursor-grabbing',
          // Corners follow the order on screen while something is held.
          orientation === 'vertical' &&
            '[[data-sorting]>&]:rounded-(--radius-cut)! [[data-sorting]>&[data-first]]:rounded-t-lg! [[data-sorting]>&[data-last]]:rounded-b-lg! data-lifted:rounded-xl',
          orientation === 'horizontal' && 'shrink-0',
          className,
        )}
        {...props}
      >
        {children}
      </li>
    </SortableItemContext>
  );
}

export interface SortableHandleProps extends ComponentProps<'button'> {
  /** Replaces the grip. */
  children?: ReactNode;
}

/** The grip that picks an item up. With it, the rest of the item scrolls and selects as usual. */
function SortableHandle({ className, children, onPointerDown, onKeyDown, onBlur, ...props }: SortableHandleProps) {
  const { engine, labels, help } = useSortableContext();
  const locale = useLocale();
  const { value, label, disabled, hold } = useItemContext();
  useLayoutEffect(() => hold(), [value]); // oxlint-disable-line react-hooks/exhaustive-deps - counts handles, once for each item
  return (
    <button
      type="button"
      data-slot="sortable-handle"
      aria-label={fillLabel(locale, labels.handle, { name: label })}
      aria-describedby={help}
      aria-disabled={disabled || undefined}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented && !disabled) engine.pointerDown(event.nativeEvent, value, { fromHandle: true });
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented && !disabled) engine.keyDown(event, value);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        engine.blur(value);
      }}
      className={cn(
        'sn-press sn-focus sn-target relative grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-40 [[data-sorting]_&]:cursor-grabbing',
        className,
      )}
      {...props}
    >
      {children ?? <GripVerticalIcon aria-hidden="true" className="size-4" />}
    </button>
  );
}

export interface SortableMenuProps {
  /** More menu items, under the ones that move. */
  children?: ReactNode;
  /** For the button that opens the menu. */
  className?: string;
}

/** A menu that moves the item without dragging. Add your own actions as children. */
function SortableMenu({ children, className }: SortableMenuProps) {
  const { engine, labels, orientation } = useSortableContext();
  const { value, label, disabled } = useItemContext();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ index: 0, count: 0 });

  const go = (index: number): void => engine.move(value, { list: 'list', index });
  const first = place.index <= 0;
  const last = place.index >= place.count - 1;

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        if (next) setPlace(engine.where(value) ?? { index: 0, count: 0 });
        setOpen(next);
      }}
    >
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={fillLabel(locale, labels.menu, { name: label })}
            data-slot="sortable-menu"
            className={cn('ms-auto text-muted-foreground', orientation === 'grid' && 'absolute inset-e-1 top-1', className)}
          >
            <EllipsisIcon aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem disabled={disabled || first} onClick={() => go(0)}>
          <ArrowUpToLineIcon aria-hidden="true" />
          {labels.top}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled || first} onClick={() => go(place.index - 1)}>
          <ArrowUpIcon aria-hidden="true" />
          {labels.up}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled || last} onClick={() => go(place.index + 1)}>
          <ArrowDownIcon aria-hidden="true" />
          {labels.down}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled || last} onClick={() => go(place.count - 1)}>
          <ArrowDownToLineIcon aria-hidden="true" />
          {labels.bottom}
        </DropdownMenuItem>
        {children ? (
          <>
            <DropdownMenuSeparator />
            {children}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { moveItem, Sortable, SortableHandle, SortableItem, SortableMenu };
export { useSortableEngine } from './use-sortable.ts';
export type { SortableMessages, SortableMove, SortableOrientation, SortablePlace } from './use-sortable.ts';
