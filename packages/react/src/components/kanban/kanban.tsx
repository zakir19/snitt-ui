'use client';

import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, EllipsisIcon, GripVerticalIcon } from 'lucide-react';
import {
  Children,
  createContext,
  isValidElement,
  use,
  useId,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import {
  useSortableEngine,
  type SortableEngine,
  type SortableMessages,
  type SortableMove,
} from '../sortable/use-sortable.ts';

const defaultLabels = defineLabels({
  help: 'Press Space to pick up, the arrow keys to move, Space to drop and Escape to cancel.',
  empty: 'No cards',
  column: 'Reorder column {name}',
  menu: 'Actions for {name}',
  up: 'Move up',
  down: 'Move down',
  moveTo: 'Move to',
  full: 'Full',
  cards: { other: 'Cards: {count}' },
  limit: { other: 'Cards: {count} of {limit}' },
  // The `In` texts are for when there are several lists to tell apart.
  picked: '{name} picked up, position {position} of {count}',
  pickedIn: '{name} picked up, {list}, position {position} of {count}',
  moved: '{name}, moved to position {position} of {count}',
  movedIn: '{name}, moved to {list}, position {position} of {count}',
  dropped: '{name} dropped, position {position} of {count}',
  droppedIn: '{name} dropped, {list}, position {position} of {count}',
  cancelled: 'Cancelled. {name} is back, position {position} of {count}',
  cancelledIn: 'Cancelled. {name} is back, {list}, position {position} of {count}',
});

export type KanbanLabels = typeof defaultLabels;

/** The card ids of every column, by the column's value. */
export type KanbanOrder = Record<string, string[]>;

interface KanbanContextValue {
  cards: SortableEngine;
  columns: SortableEngine;
  labels: KanbanLabels;
  help: string;
  movable: boolean;
}

interface ColumnContextValue {
  value: string;
  label: string;
  limit: number | undefined;
  count: number;
}

const KanbanContext = createContext<KanbanContextValue | null>(null);
const ColumnContext = createContext<ColumnContextValue | null>(null);
const CardContext = createContext<{ value: string; label: string } | null>(null);

function useKanban(): KanbanContextValue {
  const context = use(KanbanContext);
  if (!context) throw new Error('Put this part inside <Kanban>.');
  return context;
}

function useColumn(): ColumnContextValue {
  const context = use(ColumnContext);
  if (!context) throw new Error('Put this part inside <KanbanColumn>.');
  return context;
}

/** The new order of every column after a card moves. */
function moveCard(order: KanbanOrder, { id, to }: SortableMove): KanbanOrder {
  const next: KanbanOrder = {};
  for (const [column, cards] of Object.entries(order)) next[column] = cards.filter((card) => card !== id);
  const target = [...(next[to.list] ?? [])];
  target.splice(to.index, 0, id);
  next[to.list] = target;
  return next;
}

export interface KanbanProps extends Omit<ComponentProps<'div'>, 'onDrop'> {
  /**
   * Called with the card ids of every column after a card moves. Keep your
   * cards in that order, or nothing moves.
   */
  onReorder: (order: KanbanOrder, move: SortableMove) => void;
  /** Lets people reorder the columns too. Called with the column values in their new order. */
  onColumnReorder?: (order: string[]) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<KanbanLabels>;
}

/** Columns of cards that move between them, by dragging, keyboard or menu. */
function Kanban({ onReorder, onColumnReorder, labels: own, className, children, ref, ...props }: KanbanProps) {
  const labels = useLabels('kanban', defaultLabels, own);
  const locale = useLocale();
  const help = useId();

  const messages = useMemo<SortableMessages>(() => {
    const tell =
      (text: KanbanLabels['moved'], inList: KanbanLabels['movedIn']): SortableMessages['moved'] =>
      ({ name, position, count, list }) =>
        fillLabel(locale, list ? inList : text, { name, position, count, list });
    return {
      picked: tell(labels.picked, labels.pickedIn),
      moved: tell(labels.moved, labels.movedIn),
      dropped: tell(labels.dropped, labels.droppedIn),
      cancelled: tell(labels.cancelled, labels.cancelledIn),
    };
  }, [labels, locale]);

  const cards: SortableEngine = useSortableEngine({
    messages,
    onMove: (move) => {
      const order = Object.fromEntries(cards.lists().map((list) => [list.id, list.items]));
      onReorder(moveCard(order, move), move);
    },
    canDrop: ({ from, to }) => {
      if (from.list === to.list) return true;
      const column = document.getElementById(`${help}-${to.list}`);
      const limit = Number(column?.dataset.limit ?? Infinity);
      return (cards.lists().find((list) => list.id === to.list)?.items.length ?? 0) < limit;
    },
  });
  const columns: SortableEngine = useSortableEngine({
    orientation: 'horizontal',
    messages,
    onMove: ({ from, to }) => {
      const order = [...(columns.lists()[0]?.items ?? [])];
      order.splice(to.index, 0, ...order.splice(from.index, 1));
      onColumnReorder?.(order);
    },
  });

  const list = columns.list('board');
  const both = useMemo(() => mergeRefs<HTMLDivElement>(list, ref), [list, ref]);
  const movable = onColumnReorder !== undefined;
  const context = useMemo(() => ({ cards, columns, labels, help, movable }), [cards, columns, labels, help, movable]);

  return (
    <KanbanContext value={context}>
      <div
        ref={both}
        role="group"
        data-slot="kanban"
        className={cn(
          'relative isolate flex w-full min-w-0 snap-x snap-mandatory scroll-px-1 items-start gap-2 overflow-x-auto overscroll-x-contain p-1 has-data-sorting:snap-none',
          className,
        )}
        {...props}
      >
        {children}
      </div>
      <span id={help} hidden>
        {labels.help}
      </span>
    </KanbanContext>
  );
}

export interface KanbanColumnProps extends ComponentProps<'section'> {
  /** Tells the columns apart. It is the key in `onReorder`. */
  value: string;
  /** The column's name. */
  label: string;
  /** The most cards it takes. A full column refuses more. */
  limit?: number;
}

/** One column. Put a `KanbanColumnHeader` and `KanbanCards` in it. */
function KanbanColumn({ value, label, limit, className, children, ...props }: KanbanColumnProps) {
  const { help } = useKanban();
  const count = Children.toArray(children).reduce<number>(
    (sum, child) =>
      isValidElement<KanbanCardsProps>(child) && child.type === KanbanCards
        ? Children.toArray(child.props.children).length
        : sum,
    0,
  );
  const column = useMemo(() => ({ value, label, limit, count }), [value, label, limit, count]);
  return (
    <ColumnContext value={column}>
      <section
        id={`${help}-${value}`}
        aria-label={label}
        data-slot="kanban-column"
        data-sortable-item={value}
        data-sortable-label={label}
        data-limit={limit}
        data-full={limit !== undefined && count >= limit ? '' : undefined}
        className={cn(
          'relative flex w-[min(17rem,80vw)] shrink-0 snap-start flex-col rounded-xl border border-transparent bg-secondary text-secondary-foreground *:[--block-on:0] [transition:opacity_120ms]',
          // A full column steps back while a card from somewhere else is held.
          'data-full:has-data-sorting:not-has-data-dragging:opacity-60',
          className,
        )}
        {...props}
      >
        {children}
      </section>
    </ColumnContext>
  );
}

/** The column's name, its count, and whatever buttons you add as children. */
function KanbanColumnHeader({ className, children, ...props }: ComponentProps<'div'>) {
  const { columns, labels, help, movable } = useKanban();
  const { value, label, limit, count } = useColumn();
  const locale = useLocale();
  const format = numberFormat(locale);
  const full = limit !== undefined && count >= limit;
  return (
    <div data-slot="kanban-column-header" className={cn('flex min-h-11 items-center gap-2 px-3 pt-1', movable && 'ps-1', className)} {...props}>
      {movable ? (
        <button
          type="button"
          data-slot="kanban-column-handle"
          aria-label={fillLabel(locale, labels.column, { name: label })}
          aria-describedby={help}
          onPointerDown={(event) => columns.pointerDown(event.nativeEvent, value, { fromHandle: true })}
          onKeyDown={(event) => columns.keyDown(event, value)}
          onBlur={() => columns.blur(value)}
          className="sn-press sn-focus sn-target relative grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <GripVerticalIcon aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      <h3 className="min-w-0 truncate text-sm font-semibold">{label}</h3>
      <span
        data-slot="kanban-column-count"
        className={cn(
          'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md border border-transparent bg-card px-1.5 text-xs font-medium text-muted-foreground tabular-nums [transition:background-color_200ms,color_200ms]',
          full && 'bg-warning text-warning-foreground',
        )}
      >
        <span className="sr-only">
          {limit === undefined ? fillLabel(locale, labels.cards, { count }) : fillLabel(locale, labels.limit, { count, limit })}
          {full ? `. ${labels.full}` : ''}
        </span>
        <span aria-hidden="true" className="inline-flex items-center">
          <NumberTicker value={count} />
          {limit === undefined ? null : <bdi>/{format.format(limit)}</bdi>}
        </span>
      </span>
      <div className="ms-auto flex shrink-0 items-center gap-1">{children}</div>
    </div>
  );
}

export interface KanbanCardsProps extends ComponentProps<'ul'> {
  /** The cards. */
  children?: ReactNode;
}

/** The list a column's cards are in. It scrolls when there are many. */
function KanbanCards({ className, children, ref, ...props }: KanbanCardsProps) {
  const { cards, labels } = useKanban();
  const { value, label } = useColumn();
  // A ref of your own joins the one dragging needs, it does not replace it.
  const list = cards.list(value);
  const both = useMemo(() => mergeRefs(list, ref), [list, ref]);
  return (
    <ul
      ref={both}
      aria-label={label}
      data-slot="kanban-cards"
      data-sortable-label={label}
      data-empty={labels.empty}
      className={cn(
        'relative flex max-h-[min(28rem,60dvh)] min-h-20 flex-col gap-1 overflow-x-clip overflow-y-auto rounded-b-xl p-1',
        'empty:before:grid empty:before:h-18 empty:before:place-items-center empty:before:text-sm empty:before:text-muted-foreground empty:before:content-[attr(data-empty)]',
        '*:data-[slot=sortable-slot]:bg-background',
        className,
      )}
      {...props}
    >
      {children}
    </ul>
  );
}

export interface KanbanCardProps extends Omit<ComponentProps<'li'>, 'value'> {
  /** Tells the cards apart, across all columns. */
  value: string;
  /** What the card is called, for the menu and screen readers. */
  label: string;
  /**
   * Cannot be picked up.
   * @default false
   */
  disabled?: boolean;
}

const INTERACTIVE = 'a, button, input, textarea, select, label, [contenteditable="true"], [role="menuitem"]';

/** One card. The whole card is picked up; on a touch screen, hold it for a moment. */
function KanbanCard({ value, label, disabled = false, className, children, onPointerDown, onKeyDown, onBlur, ...props }: KanbanCardProps) {
  const { cards, help } = useKanban();
  const card = useMemo(() => ({ value, label }), [value, label]);
  return (
    <CardContext value={card}>
      <li
        data-slot="kanban-card"
        data-sortable-item={value}
        data-sortable-label={label}
        data-disabled={disabled ? '' : undefined}
        tabIndex={disabled ? undefined : 0}
        aria-describedby={disabled ? undefined : help}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (event.defaultPrevented) return;
          const control = (event.target as Element).closest(INTERACTIVE);
          if (control && event.currentTarget.contains(control)) return;
          cards.pointerDown(event.nativeEvent, value, { fromHandle: false });
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.target === event.currentTarget && !event.defaultPrevented) cards.keyDown(event, value);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (event.target === event.currentTarget) cards.blur(value);
        }}
        className={cn(
          'sn-focus-inset relative shrink-0 cursor-grab rounded-lg border border-transparent bg-card p-3 text-sm text-card-foreground select-none [-webkit-touch-callout:none]',
          'has-data-[slot=kanban-menu]:pe-10 data-disabled:cursor-default data-disabled:text-muted-foreground [[data-sorting]_&]:cursor-grabbing',
          className,
        )}
        {...props}
      >
        {children}
      </li>
    </CardContext>
  );
}

export interface KanbanMenuProps {
  /** More menu items, under the ones that move. */
  children?: ReactNode;
  /** For the button that opens the menu. */
  className?: string;
}

/** A card's menu: move it up, down or to another column without dragging. */
function KanbanMenu({ children, className }: KanbanMenuProps) {
  const { cards, labels } = useKanban();
  const card = use(CardContext);
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<ReturnType<SortableEngine['lists']>>([]);
  if (!card) throw new Error('Put <KanbanMenu> inside <KanbanCard>.');

  const own = lists.find((list) => list.items.includes(card.value));
  const index = own?.items.indexOf(card.value) ?? 0;
  const limitOf = (id: string): number =>
    Number(document.querySelector<HTMLElement>(`[data-slot=kanban-column][data-sortable-item="${CSS.escape(id)}"]`)?.dataset.limit ?? Infinity);

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        if (next) setLists(cards.lists());
        setOpen(next);
      }}
    >
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={fillLabel(locale, labels.menu, { name: card.label })}
            data-slot="kanban-menu"
            className={cn('absolute inset-e-1 top-1.5 text-muted-foreground', className)}
          >
            <EllipsisIcon aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem disabled={index <= 0} onClick={() => own && cards.move(card.value, { list: own.id, index: index - 1 })}>
          <ArrowUpIcon aria-hidden="true" />
          {labels.up}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!own || index >= own.items.length - 1}
          onClick={() => own && cards.move(card.value, { list: own.id, index: index + 1 })}
        >
          <ArrowDownIcon aria-hidden="true" />
          {labels.down}
        </DropdownMenuItem>
        {lists.length > 1 ? (
          <DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{labels.moveTo}</DropdownMenuLabel>
            {lists
              .filter((list) => list !== own)
              .map((list) => (
                <DropdownMenuItem
                  key={list.id}
                  disabled={open && list.items.length >= limitOf(list.id)}
                  onClick={() => cards.move(card.value, { list: list.id, index: list.items.length })}
                >
                  <ArrowRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
                  <span className="min-w-0 truncate">{list.label}</span>
                </DropdownMenuItem>
              ))}
          </DropdownMenuGroup>
        ) : null}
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

export { Kanban, KanbanCard, KanbanCards, KanbanColumn, KanbanColumnHeader, KanbanMenu, moveCard };
export type { SortableMove } from '../sortable/use-sortable.ts';
