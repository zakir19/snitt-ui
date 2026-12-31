'use client';

import {
  ArrowUpIcon,
  ChevronDownIcon,
  EllipsisVerticalIcon,
  FilterIcon,
} from 'lucide-react';
import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useLocale } from '../locale-provider/locale-provider.tsx';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../popover/popover.tsx';
import { isActive, type DataGridColumn } from './columns.ts';
import { ColumnFilter } from './filter.tsx';
import type { DataGridLabels } from './labels.ts';

export interface HeaderActions {
  /** `multi` keeps the other sorted columns. `direction` of `false` stops sorting by it. */
  sort: (id: string, options: { multi?: boolean; direction?: 'asc' | 'desc' | false; keyboard?: boolean }) => void;
  filter: (id: string, value: unknown) => void;
  pin: (id: string, side: 'start' | 'end' | false) => void;
  move: (id: string, step: -1 | 1) => void;
  group: (id: string) => void;
  hide: (id: string) => void;
  resize: (id: string, width: number | undefined) => void;
  drag: (id: string, event: ReactPointerEvent<HTMLElement>) => void;
}

export interface HeaderCellProps<TData> {
  column: DataGridColumn<TData>;
  sorted: false | 'asc' | 'desc';
  /** Its place among several sorted columns, from 1. */
  sortPlace: number;
  filterValue: unknown;
  pinned: 'start' | 'end' | false;
  grouped: boolean;
  width: number;
  canMoveEarlier: boolean;
  canMoveLater: boolean;
  labels: DataGridLabels;
  actions: HeaderActions;
  /** Little room on touch: the name opens the menu, and there are no buttons beside it. */
  compact: boolean;
}

const toolStyles =
  'size-6 rounded-sm text-muted-foreground not-aria-disabled:hover:bg-background [&_svg:not([class*=size-])]:size-3.5 pointer-coarse:size-8';

/**
 * What is inside a column header: the sort button, the filter and the menu, and
 * the resize edge. When compact, the name alone is the button for the menu.
 */
export function HeaderContent<TData>({
  column,
  sorted,
  sortPlace,
  filterValue,
  pinned,
  grouped,
  width,
  canMoveEarlier,
  canMoveLater,
  labels,
  actions,
  compact,
}: HeaderCellProps<TData>): ReactNode {
  const locale = useLocale();
  const [filterOpen, setFilterOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const name = column.header;
  const sortable = column.sortable !== false;
  const filterable = column.filterable !== false;
  const filtered = isActive(filterValue);
  const end = column.type === 'number';
  const open = filterOpen || menuOpen;
  const tools = useRef<HTMLDivElement>(null);

  const filterPanel = (
    <PopoverContent align="start" anchor={tools} className="w-60 p-3 font-normal text-foreground">
      <PopoverTitle className="mb-2">{fillLabel(locale, labels.filter, { name })}</PopoverTitle>
      <ColumnFilter column={column} value={filterValue} onChange={(value) => actions.filter(column.id, value)} labels={labels} />
    </PopoverContent>
  );
  const menu = (
    <DropdownMenuContent align="start" className="font-normal">
      {filterable ? (
        <>
          {/* After the menu has given focus back, so the popover keeps it. */}
          <DropdownMenuItem onClick={() => setTimeout(() => setFilterOpen(true), 60)}>
            {fillLabel(locale, labels.filter, { name })}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      ) : null}
      {sortable ? (
        <>
          <DropdownMenuItem onClick={() => actions.sort(column.id, { direction: 'asc' })}>{labels.sortAscending}</DropdownMenuItem>
          <DropdownMenuItem onClick={() => actions.sort(column.id, { direction: 'desc' })}>{labels.sortDescending}</DropdownMenuItem>
          {sorted ? (
            <DropdownMenuItem onClick={() => actions.sort(column.id, { direction: false })}>{labels.clearSort}</DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
        </>
      ) : null}
      {pinned !== 'start' ? <DropdownMenuItem onClick={() => actions.pin(column.id, 'start')}>{labels.pinStart}</DropdownMenuItem> : null}
      {pinned !== 'end' ? <DropdownMenuItem onClick={() => actions.pin(column.id, 'end')}>{labels.pinEnd}</DropdownMenuItem> : null}
      {pinned ? <DropdownMenuItem onClick={() => actions.pin(column.id, false)}>{labels.unpin}</DropdownMenuItem> : null}
      <DropdownMenuItem disabled={!canMoveEarlier} onClick={() => actions.move(column.id, -1)}>
        {labels.moveEarlier}
      </DropdownMenuItem>
      <DropdownMenuItem disabled={!canMoveLater} onClick={() => actions.move(column.id, 1)}>
        {labels.moveLater}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      {(column.groupable ?? (column.type === 'select' || column.type === 'boolean')) ? (
        <DropdownMenuItem onClick={() => actions.group(column.id)}>{grouped ? labels.ungroup : labels.group}</DropdownMenuItem>
      ) : null}
      {column.resizable !== false ? (
        <DropdownMenuItem onClick={() => actions.resize(column.id, undefined)}>{labels.autoWidth}</DropdownMenuItem>
      ) : null}
      {column.hideable !== false ? (
        <DropdownMenuItem onClick={() => actions.hide(column.id)}>{labels.hide}</DropdownMenuItem>
      ) : null}
    </DropdownMenuContent>
  );
  const sortArrow = (
    <ArrowUpIcon
      aria-hidden="true"
      data-sorted={sorted || undefined}
      className={cn(
        'size-3.5 shrink-0 [transition:rotate_var(--spring-pop),opacity_120ms,scale_var(--spring-pop)] motion-reduce:transition-opacity',
        sorted ? 'opacity-100' : 'scale-75 opacity-0',
        sorted === 'desc' && 'rotate-180',
      )}
    />
  );
  const edge = column.resizable !== false ? <ResizeEdge column={column} width={width} labels={labels} onResize={actions.resize} /> : null;

  if (compact) {
    return (
      <>
        <div ref={tools} className="flex h-full min-w-0">
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  data-slot="data-grid-sort"
                  data-grid-tool=""
                  data-grid-menu=""
                  tabIndex={-1}
                  aria-label={fillLabel(locale, labels.columnMenu, { name })}
                  className={cn(
                    // Out to the edges of the header, so all of it can be pressed.
                    'sn-focus-inset -mx-3 flex h-full w-[calc(100%+--spacing(6))] min-w-0 cursor-pointer items-center gap-1 px-3 font-medium select-none',
                    sorted && 'text-foreground',
                    end && 'flex-row-reverse',
                  )}
                />
              }
            >
              <span className="truncate">{name}</span>
              {sorted ? sortArrow : null}
              {sortPlace > 0 ? <span className="text-xs tabular-nums">{sortPlace}</span> : null}
              {filtered ? <FilterIcon aria-hidden="true" data-filtered="" className="size-3.5 shrink-0 text-primary-ink" /> : null}
              {!sorted && !filtered ? <ChevronDownIcon aria-hidden="true" className="size-3.5 shrink-0" /> : null}
            </DropdownMenuTrigger>
            {menu}
          </DropdownMenu>
        </div>
        {filterable ? (
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            {filterPanel}
          </Popover>
        ) : null}
        {edge}
      </>
    );
  }

  return (
    <>
      {/* On touch the menu is always there, so the name makes room for it. */}
      <div className={cn('flex h-full min-w-0 items-center', end ? 'justify-end pointer-coarse:ps-8' : 'pointer-coarse:pe-8')}>
        <button
          type="button"
          data-slot="data-grid-sort"
          data-grid-tool=""
          tabIndex={-1}
          className={cn(
            'flex h-7 max-w-full min-w-0 items-center gap-1 rounded-sm font-medium select-none',
            sortable ? 'cursor-pointer hover:text-foreground' : 'cursor-default',
            sorted && 'text-foreground',
            end && 'flex-row-reverse',
          )}
          onPointerDown={(event) => actions.drag(column.id, event)}
          onClick={(event) => {
            if (sortable) actions.sort(column.id, { multi: event.shiftKey, keyboard: event.detail === 0 });
          }}
        >
          <span className="truncate">{name}</span>
          {sortArrow}
          {sortPlace > 0 ? <span className="text-xs tabular-nums">{sortPlace}</span> : null}
        </button>
      </div>
      {/* Lies over the end of the header, so names keep the whole width until you reach for it. */}
      <div
        ref={tools}
        data-slot="data-grid-tools"
        data-open={open ? '' : undefined}
        data-filtered={filtered ? '' : undefined}
        className={cn(
          'absolute inset-y-0 flex items-center gap-0.5 bg-muted px-1 opacity-0 transition-opacity duration-100',
          'group-hover/head:opacity-100 group-focus-within/head:opacity-100 data-open:opacity-100 pointer-coarse:opacity-100',
          'data-filtered:opacity-100',
          end ? 'inset-s-0.5' : 'inset-e-1.5',
        )}
      >
        {filterable ? (
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  tabIndex={-1}
                  data-grid-tool=""
                  data-active={filtered ? '' : undefined}
                  aria-label={fillLabel(locale, labels.filter, { name })}
                  className={cn(
                    toolStyles,
                    filtered ? 'bg-primary text-primary-foreground not-aria-disabled:hover:bg-primary-hover' : 'pointer-coarse:hidden',
                  )}
                />
              }
            >
              <FilterIcon aria-hidden="true" />
            </PopoverTrigger>
            {filterPanel}
          </Popover>
        ) : null}
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-xs"
                tabIndex={-1}
                data-grid-tool=""
                data-grid-menu=""
                aria-label={fillLabel(locale, labels.columnMenu, { name })}
                className={toolStyles}
              />
            }
          >
            {pinned || grouped ? <ChevronDownIcon aria-hidden="true" /> : <EllipsisVerticalIcon aria-hidden="true" />}
          </DropdownMenuTrigger>
          {menu}
        </DropdownMenu>
      </div>
      {edge}
    </>
  );
}

/** The edge you drag to make a column wider. Alt and the arrow keys on the header do the same. */
function ResizeEdge<TData>({
  column,
  width,
  labels,
  onResize,
}: {
  column: DataGridColumn<TData>;
  width: number;
  labels: DataGridLabels;
  onResize: HeaderActions['resize'];
}) {
  const locale = useLocale();
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={fillLabel(locale, labels.resize, { name: column.header })}
      aria-valuenow={Math.round(width)}
      aria-valuemin={column.minWidth ?? 64}
      aria-valuemax={640}
      data-slot="data-grid-resize"
      className="group/edge absolute inset-y-0 inset-e-0 flex w-2 cursor-col-resize touch-none justify-end pointer-coarse:w-4"
      onDoubleClick={() => onResize(column.id, undefined)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const edge = event.currentTarget;
        edge.setPointerCapture(event.pointerId);
        edge.dataset.resizing = '';
        const start = event.clientX;
        const sign = getComputedStyle(edge).direction === 'rtl' ? -1 : 1;
        const move = (next: PointerEvent): void => onResize(column.id, width + (next.clientX - start) * sign);
        const stop = (): void => {
          delete edge.dataset.resizing;
          edge.removeEventListener('pointermove', move);
          edge.removeEventListener('lostpointercapture', stop);
        };
        edge.addEventListener('pointermove', move);
        edge.addEventListener('lostpointercapture', stop);
      }}
    >
      <span className="my-2 w-0.5 rounded-full bg-input opacity-0 transition-opacity group-hover/head:opacity-60 group-hover/edge:opacity-100 group-data-resizing/edge:bg-ring group-data-resizing/edge:opacity-100" />
    </div>
  );
}
