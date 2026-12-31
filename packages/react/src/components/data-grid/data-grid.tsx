'use client';

import {
  columnFilteringFeature,
  columnGroupingFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createExpandedRowModel,
  createFilteredRowModel,
  createGroupedRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type Row,
  type RowData,
  type Updater,
} from '@tanstack/react-table';
import { defaultRangeExtractor, useVirtualizer } from '@tanstack/react-virtual';
import { ChevronRightIcon } from 'lucide-react';
import {
  Fragment,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { useElementSize } from '../../hooks/use-element-size.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { fillLabel } from '../../lib/labels.ts';
import { isComposing, isEditable } from '../../lib/keys.ts';
import { motion, travel } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { ActionBar, ActionBarCount } from '../action-bar/action-bar.tsx';
import { Button } from '../button/button.tsx';
import { Checkbox } from '../checkbox/checkbox.tsx';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyTitle } from '../empty/empty.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { PaginationBar, PaginationPageSize } from '../pagination/pagination.tsx';
import { Skeleton } from '../skeleton/skeleton.tsx';
import {
  WIDTHS,
  compareValues,
  dataGridColumns,
  download,
  formatValue,
  isActive,
  passes,
  toCsv,
  type DataGridColumn,
  type DataGridColumnOptions,
  type DataGridColumnType,
  type DataGridOption,
} from './columns.ts';
import { dragColumn } from './drag.ts';
import { CellEditor, type EditMove } from './editor.tsx';
import { HeaderContent, type HeaderActions } from './header.tsx';
import { defaultLabels, type DataGridLabels } from './labels.ts';
import { EMPTY_STATE, type DataGridState } from './state.ts';
import { Toolbar } from './toolbar.tsx';

const features = tableFeatures({
  columnFilteringFeature,
  columnGroupingFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  expandedRowModel: createExpandedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  groupedRowModel: createGroupedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
});

type Features = typeof features;

const HEAD = '@head';
const SELECT = '_select';
const EXPAND = '_expand';
const ROW_HEIGHT = { compact: 32, default: 40, roomy: 48 };
const HEAD_HEIGHT = { compact: 32, default: 36, roomy: 44 };
/** Above this many rows only the ones near the view are on the page. */
const VIRTUAL_FROM = 60;
/** On touch, a grid narrower than this gives its width to names and values instead of header buttons. */
const COMPACT_BELOW = 512;
/** The most of the room one column takes there, so a second one and a part of a third show. */
const COMPACT_SHARE = 0.45;

interface Item<TData extends RowData> {
  key: string;
  row: Row<Features, TData>;
  detail: boolean;
}

export interface DataGridEdit<TData> {
  row: TData;
  rowId: string;
  columnId: string;
  value: unknown;
}

export interface DataGridProps<TData extends RowData> {
  /** The rows. Keep the array the same between renders until the data changes. */
  data: TData[];
  /** Made with `dataGridColumns()`. Keep it outside the component or memoise it. */
  columns: DataGridColumn<TData>[];
  /** An id that stays with the row, so selection survives sorting and new data. The position by default. */
  getRowId?: (row: TData) => string;
  /** Names the grid. Use this or `aria-labelledby`. */
  'aria-label'?: string;
  /** The id of a heading that names the grid. */
  'aria-labelledby'?: string;
  /** A box on every row, with ranges by Shift and one box for all. */
  selectable?: boolean;
  /**
   * What can be done with the selected rows. They go in an action bar under the grid.
   * With `manual`, `rows` holds the picked rows that have been in `data` while the grid
   * was open, as they were last seen. That needs `getRowId`. A row picked through
   * `state` or `initialState` that never was in `data` is counted but not in `rows`.
   */
  selectionActions?: (rows: TData[], clear: () => void) => ReactNode;
  /** Search, column and row height menus and CSV export above the grid. */
  toolbar?: boolean;
  /** Your own buttons in the toolbar. */
  toolbarActions?: ReactNode;
  /** Rows on a page. Leave it out to show them all in one scrolling list. */
  pageSize?: number;
  /** The page sizes people can pick. @default [10, 20, 50, 100] */
  pageSizeOptions?: number[];
  /** Makes rows open, and draws what is inside. */
  renderDetail?: (row: TData) => ReactNode;
  /** Called when someone changes an editable cell. Update `data` with the new value. */
  onCellEdit?: (edit: DataGridEdit<TData>) => void | Promise<unknown>;
  /** Called near the end of the list, for endless scrolling. */
  onEndReached?: () => void;
  /** You sort, filter and page on the server: the grid shows `data` as it is and reports changes. */
  manual?: boolean;
  /** How many rows there are on the server, with `manual`. */
  rowCount?: number;
  /** Shows placeholder rows, or dims the rows already there. */
  loading?: boolean;
  /** What went wrong. Shown in place of the rows. */
  error?: ReactNode;
  /** Adds a button to the error. */
  onRetry?: () => void;
  /** Replaces the block shown when there are no rows at all. */
  empty?: ReactNode;
  /** Keeps off-screen rows off the page. On by itself above 60 rows. */
  virtual?: boolean;
  /** How it starts: sorting, filters, hidden columns and the rest, for example saved from last time. */
  initialState?: Partial<DataGridState>;
  /** The parts of the state you want to own. */
  state?: Partial<DataGridState>;
  /** Called with the whole state after every change. Save it to bring the view back later. */
  onStateChange?: (state: DataGridState) => void;
  /** The name of the exported file. @default 'export' */
  exportName?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<DataGridLabels>;
  /** Sizes the box that scrolls. @default 'max-h-120' */
  scrollClassName?: string;
  className?: string;
}

function resolve<T>(updater: Updater<T>, current: T): T {
  return typeof updater === 'function' ? (updater as (old: T) => T)(current) : updater;
}

/**
 * A grid for working with many rows: sort, filter, page, select, arrange
 * columns, group, open rows and edit cells, all from the keyboard too.
 */
function DataGrid<TData extends RowData>({
  data,
  columns,
  getRowId,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  selectable = false,
  selectionActions,
  toolbar = false,
  toolbarActions,
  pageSize,
  pageSizeOptions = [10, 20, 50, 100],
  renderDetail,
  onCellEdit,
  onEndReached,
  manual = false,
  rowCount,
  loading = false,
  error,
  onRetry,
  empty,
  virtual: virtualProp,
  initialState,
  state: controlled,
  onStateChange,
  exportName = 'export',
  labels: own,
  scrollClassName,
  className,
}: DataGridProps<TData>) {
  const labels = useLabels('data-grid', defaultLabels, own);
  const locale = useLocale();
  const words = useMemo(() => ({ yes: labels.yes, no: labels.no }), [labels.yes, labels.no]);
  const format = (value: number): string => numberFormat(locale).format(value);

  const [ownState, setOwnState] = useState<DataGridState>(() => ({
    ...EMPTY_STATE,
    pagination: { pageIndex: 0, pageSize: pageSize ?? Number.MAX_SAFE_INTEGER },
    ...initialState,
  }));
  const state: DataGridState = { ...ownState, ...controlled };
  const latest = useRef(state);
  useLayoutEffect(() => {
    latest.current = state;
  });
  const patch = (changes: Partial<DataGridState>): void => {
    const next = { ...latest.current, ...changes };
    latest.current = next;
    setOwnState(next);
    onStateChange?.(next);
  };
  const firstPage = (): DataGridState['pagination'] => ({ ...latest.current.pagination, pageIndex: 0 });

  const byId = useMemo(() => new Map(columns.map((column) => [column.id, column])), [columns]);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useElementSize(scroller);
  const touch = useMediaQuery('(pointer: coarse)');
  // Where there is little room, the name of a column is the button for its menu.
  const compact = touch && box.width > 0 && box.width < COMPACT_BELOW;
  // On touch the column menu is otherwise always in the header, so columns leave it room beside the name.
  const toolRoom = touch && !compact ? 32 : 0;

  // Only whether details exist matters, not which function draws them.
  const hasDetail = Boolean(renderDetail);
  const definitions = useMemo(() => {
    const special = (id: string): ColumnDef<Features, TData, unknown> => ({ id, size: 44, minSize: 44, enableSorting: false });
    return [
      ...(selectable ? [special(SELECT)] : []),
      ...(hasDetail ? [special(EXPAND)] : []),
      ...columns.map(
        (column): ColumnDef<Features, TData, unknown> => ({
          id: column.id,
          accessorFn: (row: TData) => column.accessor(row),
          size: (column.width ?? WIDTHS[column.type ?? 'text']) + toolRoom,
          minSize: column.minWidth ?? 64,
          maxSize: 640,
          sortFn: (a, b) => compareValues(column, column.accessor(a.original), column.accessor(b.original), locale),
          filterFn: (row, _id, filter) => passes(column.type ?? 'text', column.accessor(row.original), filter, locale),
          getGroupingValue: (row: TData) => String(column.accessor(row) ?? ''),
        }),
      ),
    ];
  }, [columns, selectable, hasDetail, locale, toolRoom]);

  const specials = [...(selectable ? [SELECT] : []), ...(renderDetail ? [EXPAND] : [])];
  const pinning = {
    start: [...specials, ...state.columnPinning.start],
    end: state.columnPinning.end,
  };

  const table = useTable({
    features,
    data,
    columns: definitions,
    getRowId: getRowId ? (row: TData) => getRowId(row) : undefined,
    state: {
      sorting: state.sorting,
      columnFilters: state.columnFilters,
      globalFilter: state.globalFilter,
      pagination: state.pagination,
      rowSelection: state.rowSelection,
      columnVisibility: state.columnVisibility,
      columnOrder: state.columnOrder.length ? [...specials, ...state.columnOrder] : [],
      columnPinning: pinning,
      columnSizing: state.columnSizing,
      grouping: state.grouping,
      expanded: state.expanded,
    },
    onRowSelectionChange: (updater) => patch({ rowSelection: resolve(updater, latest.current.rowSelection) }),
    onExpandedChange: (updater) => patch({ expanded: resolve(updater, latest.current.expanded) as Record<string, boolean> }),
    enableRowSelection: selectable,
    getRowCanExpand: (row: Row<Features, TData>) => Boolean(renderDetail) || row.subRows.length > 0,
    manualSorting: manual,
    manualFiltering: manual,
    manualPagination: manual,
    rowCount: manual ? rowCount : undefined,
    autoResetPageIndex: false,
    autoResetExpanded: false,
    groupedColumnMode: false,
    getColumnCanGlobalFilter: (column) => byId.has(column.id),
    globalFilterFn: (row, columnId, query) => {
      const column = byId.get(columnId);
      if (!column) return false;
      return formatValue(column, column.accessor(row.original), locale, words)
        .toLocaleLowerCase(locale)
        .includes(String(query).toLocaleLowerCase(locale));
    },
  });

  /* ---------------------------------------------------------------- columns */

  const start = table.getStartVisibleLeafColumns();
  const center = table.getCenterVisibleLeafColumns();
  const end = table.getEndVisibleLeafColumns();
  const leaves = [...start, ...center, ...end];
  const colIds = leaves.map((column) => column.id);
  // A width someone has chosen is kept. The others shrink where there is little room.
  const cap = Math.floor((box.width - leaves.reduce((sum, column) => sum + (byId.has(column.id) ? 0 : column.getSize()), 0)) * COMPACT_SHARE);
  const sizeOf = (column: (typeof leaves)[number]): number =>
    compact && byId.has(column.id) && state.columnSizing[column.id] === undefined
      ? Math.max(column.columnDef.minSize ?? 64, Math.min(column.getSize(), cap))
      : column.getSize();
  const total = leaves.reduce((sum, column) => sum + sizeOf(column), 0);

  const grid = useRef<HTMLTableElement>(null);
  // Room to spare is shared by the columns nobody has resized, in step with their widths.
  const flexible = leaves.filter((column) => byId.has(column.id) && state.columnSizing[column.id] === undefined);
  const share = flexible.reduce((sum, column) => sum + sizeOf(column), 0);
  const spare = share ? Math.max(0, box.width - total) : 0;
  const widths = new Map(
    leaves.map((column) => [
      column.id,
      sizeOf(column) + (flexible.includes(column) ? Math.floor((spare * sizeOf(column)) / share) : 0),
    ]),
  );
  const widthOf = (id: string): number => widths.get(id) ?? 0;
  // On a narrow screen pinned columns would cover everything, so only the boxes stay.
  const pinnedWidth = [...start, ...end].reduce((sum, column) => sum + widthOf(column.id), 0);
  const roomToPin = box.width === 0 || pinnedWidth < box.width * 0.6;
  const offsets = new Map<string, { side: 'start' | 'end'; at: number; edge: boolean }>();
  const stuck = start.filter((column) => roomToPin || specials.includes(column.id));
  stuck.reduce((at, column, index) => {
    offsets.set(column.id, { side: 'start', at, edge: index === stuck.length - 1 });
    return at + widthOf(column.id);
  }, 0);
  if (roomToPin) {
    [...end].reverse().reduce((at, column, index) => {
      offsets.set(column.id, { side: 'end', at, edge: index === end.length - 1 });
      return at + widthOf(column.id);
    }, 0);
  }
  const pinStyle = (id: string): CSSProperties | undefined => {
    const pin = offsets.get(id);
    if (!pin) return undefined;
    return pin.side === 'start' ? { insetInlineStart: pin.at } : { insetInlineEnd: pin.at };
  };
  const startWidth = stuck.reduce((sum, column) => sum + widthOf(column.id), 0);

  /* ------------------------------------------------------------------- rows */

  const modelRows = table.getRowModel().rows;
  const items: Item<TData>[] = [];
  for (const row of modelRows) {
    items.push({ key: row.id, row, detail: false });
    if (renderDetail && !row.getIsGrouped() && row.getIsExpanded()) items.push({ key: `${row.id}\u0000detail`, row, detail: true });
  }

  const filteredCount = manual ? (rowCount ?? data.length) : table.getFilteredRowModel().rows.length;
  const paged = pageSize !== undefined;
  // Group and detail rows are rows of the grid too, so the count has room for them.
  const rowTotal =
    (manual || error || !items.length ? filteredCount : paged ? table.getPrePaginatedRowModel().rows.length : modelRows.length) +
    items.filter((item) => item.detail).length;
  const pageCount = paged ? Math.max(1, table.getPageCount()) : 1;
  const backTo = useEffectEvent((pageIndex: number) => patch({ pagination: { ...state.pagination, pageIndex } }));
  useEffect(() => {
    if (paged && !loading && state.pagination.pageIndex > pageCount - 1) backTo(pageCount - 1);
  }, [paged, loading, state.pagination.pageIndex, pageCount]);

  // With `manual` only one page is here, so rows are remembered as they go by.
  const [seenRows] = useState(() => new Map<string, TData>());
  if (manual && selectionActions && getRowId) {
    for (const row of table.getCoreRowModel().flatRows) seenRows.set(row.id, row.original);
  }
  const picked = selectable ? Object.keys(state.rowSelection).filter((id) => state.rowSelection[id]) : [];
  const selected = picked.flatMap((id) => {
    const row = table.getCoreRowModel().rowsById[id]?.original ?? seenRows.get(id);
    return row === undefined ? [] : [row];
  });
  // A server's other pages are picked too. Without `manual`, an id with no row has been removed.
  const selectedCount = manual ? picked.length : selected.length;

  const [active, setActive] = useState<{ row: string; col: string }>({ row: HEAD, col: '' });
  const activeIndex = items.findIndex((item) => item.key === active.row);
  const activeRow = active.row === HEAD || activeIndex < 0 ? HEAD : active.row;
  const activeCol = colIds.includes(active.col) ? active.col : (colIds[0] ?? '');

  const density = state.density;
  const rowHeight = ROW_HEIGHT[density];
  const headHeight = HEAD_HEIGHT[density];
  const virtual = virtualProp ?? (Boolean(onEndReached) || items.length > VIRTUAL_FROM);
  const virtualizer = useVirtualizer({
    count: items.length,
    enabled: virtual,
    getScrollElement: () => scroller.current,
    estimateSize: (index) => (items[index]?.detail ? 96 : rowHeight),
    getItemKey: (index) => items[index]?.key ?? index,
    overscan: 8,
    // Lets the server draw the first screen.
    initialRect: { width: 0, height: 480 },
    scrollMargin: headHeight,
    scrollPaddingStart: headHeight,
    // The row with focus stays on the page however far you scroll, so focus is never lost.
    rangeExtractor: (range) => {
      const shown = defaultRangeExtractor(range);
      if (activeIndex >= 0 && !shown.includes(activeIndex)) shown.push(activeIndex);
      return shown.sort((a, b) => a - b);
    },
  });
  useLayoutEffect(() => {
    virtualizer.measure();
  }, [virtualizer, rowHeight]);

  const virtualItems = virtual ? virtualizer.getVirtualItems() : [];
  const lastShown = virtualItems.at(-1)?.index ?? -1;
  const asked = useRef(-1);
  useEffect(() => {
    if (!onEndReached || loading || lastShown < 0 || lastShown < items.length - 8 || asked.current === items.length) return;
    asked.current = items.length;
    onEndReached();
  }, [onEndReached, loading, lastShown, items.length]);

  /* ----------------------------------------------------------------- motion */

  /** Where the rows were, so they can travel from there after the next render. */
  const before = useRef<Map<string, number> | null>(null);
  const remember = (): void => {
    const body = grid.current?.tBodies[0];
    if (!body) return;
    before.current = new Map(
      [...body.querySelectorAll<HTMLTableRowElement>('tr[data-key]')].map((row) => [row.dataset.key!, row.getBoundingClientRect().top]),
    );
  };
  useLayoutEffect(() => {
    const places = before.current;
    before.current = null;
    const body = grid.current?.tBodies[0];
    if (!places || !body) return;
    const rows = [...body.querySelectorAll<HTMLTableRowElement>('tr[data-key]')];
    // Past fifty rows a crowd in motion says nothing, so they fade in instead.
    if (rows.length > 50 && !virtual) {
      motion(body, { opacity: [0.2, 1] }, { duration: 120 });
      return;
    }
    for (const row of rows) {
      const was = places.get(row.dataset.key!);
      if (was === undefined) motion(row, { opacity: [0, 1] }, { duration: 160 });
      else {
        const distance = was - row.getBoundingClientRect().top;
        const animation = travel(row, 'translate', [0, distance], { spring: 'move' });
        if (!animation) continue;
        // A travelling row is solid, and the ones going up pass over the ones going down.
        row.dataset.moving = distance > 0 ? 'up' : 'down';
        animation.addEventListener('finish', () => delete row.dataset.moving);
      }
    }
    // Runs for what moves rows. Without a remembered place it does nothing.
  }, [state.sorting, state.expanded, state.grouping, virtual]);

  /* ---------------------------------------------------------------- actions */

  const sort: HeaderActions['sort'] = (id, { multi = false, direction, keyboard = false }) => {
    const current = latest.current.sorting;
    const now = current.find((entry) => entry.id === id);
    const next = direction ?? (!now ? 'asc' : now.desc ? false : 'desc');
    let sorting;
    if (next === false) sorting = current.filter((entry) => entry.id !== id);
    else {
      const entry = { id, desc: next === 'desc' };
      // With Shift the column joins the others and keeps its place among them.
      sorting = !multi ? [entry] : now ? current.map((old) => (old.id === id ? entry : old)) : [...current, entry];
    }
    if (!keyboard) remember();
    patch({ sorting, pagination: firstPage() });
    announce(
      next === false
        ? labels.unsorted
        : fillLabel(locale, next === 'asc' ? labels.sortedAscending : labels.sortedDescending, { name: byId.get(id)?.header ?? id }),
    );
  };

  const setFilter = (id: string, value: unknown): void => {
    const others = latest.current.columnFilters.filter((filter) => filter.id !== id);
    patch({ columnFilters: value === undefined ? others : [...others, { id, value }], pagination: firstPage() });
  };

  const group = (id: string): void => {
    const grouping = latest.current.grouping.includes(id)
      ? latest.current.grouping.filter((item) => item !== id)
      : [...latest.current.grouping, id];
    patch({ grouping, expanded: {}, pagination: firstPage() });
  };

  /** The order of all the columns people can move, hidden ones included. */
  const order = (): string[] => {
    const all = columns.map((column) => column.id);
    const chosen = latest.current.columnOrder.filter((id) => byId.has(id));
    return [...chosen, ...all.filter((id) => !chosen.includes(id))];
  };
  const pinOf = (id: string): 'start' | 'end' | false =>
    state.columnPinning.start.includes(id) ? 'start' : state.columnPinning.end.includes(id) ? 'end' : false;
  /** The visible columns that share a place with this one, so it can move among them. */
  const neighbours = (id: string): string[] => {
    const pin = pinOf(id);
    return (pin === 'start' ? start : pin === 'end' ? end : center).map((column) => column.id).filter((item) => byId.has(item));
  };
  const reorder = (id: string, next: string[]): void => {
    const pin = pinOf(id);
    if (pin) {
      const rest = latest.current.columnPinning[pin].filter((item) => !next.includes(item));
      patch({ columnPinning: { ...latest.current.columnPinning, [pin]: [...next, ...rest] } });
    } else {
      const queue = [...next];
      patch({ columnOrder: order().map((item) => (next.includes(item) ? queue.shift()! : item)) });
    }
    announce(fillLabel(locale, labels.moved, { name: byId.get(id)?.header ?? id, position: next.indexOf(id) + 1 }));
  };

  const actions: HeaderActions = {
    sort,
    filter: setFilter,
    group,
    pin: (id, side) => {
      const without = {
        start: latest.current.columnPinning.start.filter((item) => item !== id),
        end: latest.current.columnPinning.end.filter((item) => item !== id),
      };
      if (side === 'start') without.start.push(id);
      if (side === 'end') without.end.unshift(id);
      patch({ columnPinning: without });
    },
    move: (id, step) => {
      const group = neighbours(id);
      const at = group.indexOf(id);
      const to = at + step;
      if (to < 0 || to >= group.length) return;
      const next = [...group];
      next.splice(to, 0, ...next.splice(at, 1));
      reorder(id, next);
    },
    hide: (id) => {
      // The menu button leaves with its column, so focus moves to the header beside it.
      const at = colIds.indexOf(id);
      const next = { row: HEAD, col: colIds[at + 1] ?? colIds[at - 1] ?? '' };
      setActive(next);
      patch({ columnVisibility: { ...latest.current.columnVisibility, [id]: false } });
      setTimeout(() => cellAt(next.row, next.col)?.focus(), 60);
    },
    resize: (id, width) => {
      const column = byId.get(id);
      const sizing = { ...latest.current.columnSizing };
      if (width === undefined) delete sizing[id];
      else sizing[id] = Math.round(Math.min(640, Math.max(column?.minWidth ?? 64, width)));
      patch({ columnSizing: sizing });
    },
    drag: (id, event) => {
      if (grid.current) dragColumn(event.nativeEvent, grid.current, id, neighbours(id), (next) => reorder(id, next));
    },
  };

  const exportRows = (): void => {
    const rows: TData[] = [];
    const walk = (list: Row<Features, TData>[]): void => {
      for (const row of list) {
        if (row.getIsGrouped()) walk(row.subRows);
        else rows.push(row.original);
      }
    };
    walk(table.getSortedRowModel().rows);
    const visible = leaves.flatMap((column) => byId.get(column.id) ?? []);
    download(exportName, toCsv(visible, rows, locale, words));
    announce(fillLabel(locale, labels.exported, { count: rows.length }));
  };

  const toggleExpanded = (row: Row<Features, TData>, pointer: boolean): void => {
    if (pointer) remember();
    row.toggleExpanded();
  };

  /* ----------------------------------------------------------------- select */

  const shift = useRef(false);
  const selectRow = (row: Row<Features, TData>, checked: boolean, range: boolean): void => {
    // The table reads the box and the Shift key from an event, and does the range itself.
    row.getToggleSelectedHandler()({ target: { checked }, shiftKey: range });
  };
  const nameOf = (row: Row<Features, TData>): string => {
    const named = columns.find((column) => column.rowHeader) ?? columns[0];
    return named ? formatValue(named, named.accessor(row.original), locale, words) : row.id;
  };

  /* ---------------------------------------------------------------- editing */

  const [editing, setEditing] = useState<{ row: string; col: string; initial?: string } | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const focusNext = useRef<{ row: string; col: string } | null>(null);

  const canEdit = (row: Row<Features, TData>, column: DataGridColumn<TData> | undefined): boolean =>
    Boolean(onCellEdit && column && !row.getIsGrouped()) &&
    (typeof column!.editable === 'function' ? column!.editable(row.original) : column!.editable === true);

  const cellAt = (row: string, col: string): HTMLElement | null => {
    const table = grid.current;
    if (!table) return null;
    const line = `[data-row="${CSS.escape(row)}"]`;
    return table.querySelector(`${line}[data-col="${CSS.escape(col)}"]`) ?? table.querySelector(`${line}[data-col="*"]`);
  };

  const commit = (row: Row<Features, TData>, columnId: string, value: unknown): void => {
    const key = `${row.id} ${columnId}`;
    const saved = (): void => {
      requestAnimationFrame(() => {
        // The tint says which cell was saved, then gets out of the way.
        cellAt(row.id, columnId)?.animate(
          [{ backgroundColor: 'color-mix(in oklab, var(--color-primary) 18%, transparent)' }, { backgroundColor: 'transparent' }],
          { duration: 600, easing: 'ease-out' },
        );
      });
    };
    const result = onCellEdit?.({ row: row.original, rowId: row.id, columnId, value });
    if (!result || typeof result.then !== 'function') return saved();
    setPending((now) => new Set(now).add(key));
    const settle = (): void =>
      setPending((now) => {
        const next = new Set(now);
        next.delete(key);
        return next;
      });
    result.then(
      () => {
        settle();
        saved();
      },
      () => {
        settle();
        announce(labels.saveFailed, 'assertive');
      },
    );
  };

  const finishEdit = (row: Row<Features, TData>, columnId: string, value: unknown, move: EditMove): void => {
    setEditing(null);
    if (value !== undefined) commit(row, columnId, value);
    if (move === 'none') return;
    const rowAt = items.findIndex((item) => item.key === row.id);
    const colAt = colIds.indexOf(columnId);
    let target = { row: row.id, col: columnId };
    if (move === 'down') target = { row: items[rowAt + 1]?.key ?? row.id, col: columnId };
    if (move === 'next' || move === 'previous') {
      target = { row: row.id, col: colIds[colAt + (move === 'next' ? 1 : -1)] ?? columnId };
    }
    setActive(target);
    focusNext.current = target;
  };

  /* --------------------------------------------------------------- keyboard */

  const rowKeys = [HEAD, ...items.map((item) => item.key)];

  const go = (rowAt: number, colAt: number): void => {
    const row = rowKeys[Math.max(0, Math.min(rowKeys.length - 1, rowAt))]!;
    const col = colIds[Math.max(0, Math.min(colIds.length - 1, colAt))]!;
    setActive({ row, col });
    focusNext.current = { row, col };
    if (virtual && rowAt > 0) virtualizer.scrollToIndex(Math.min(rowAt, rowKeys.length - 1) - 1, { align: 'auto' });
    // Already there, as at an edge: nothing renders, so focus it now.
    cellAt(row, col)?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLTableElement>): void => {
    const target = event.target as HTMLElement;
    // Menus and popovers from the header bubble through here, though they are elsewhere on the page.
    if (event.defaultPrevented || !event.currentTarget.contains(target) || isComposing(event)) return;
    const cell = target.closest<HTMLElement>('[data-row]');
    if (!cell) return;
    const rowKey = cell.dataset.row!;
    const colId = cell.dataset.col === '*' ? activeCol : cell.dataset.col!;
    const rowAt = rowKeys.indexOf(rowKey);
    const colAt = colIds.indexOf(colId);
    const inside = target !== cell;
    if (inside && event.key === 'Escape') {
      event.preventDefault();
      cell.focus();
      return;
    }
    // Inside a text field the keys belong to the field.
    if (inside && isEditable(target)) return;

    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const view = scroller.current;
    // A screen of rows. When the grid does not scroll, all of it is on screen.
    const page = view && view.scrollHeight > view.clientHeight ? Math.max(1, Math.floor(view.clientHeight / rowHeight) - 2) : Math.max(10, items.length);
    const command = event.ctrlKey || event.metaKey;
    const item = items[rowAt - 1];
    const column = byId.get(colId);

    if (event.altKey && rowKey === HEAD && column) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const step = (event.key === 'ArrowRight') !== rtl ? 16 : -16;
        if (column.resizable !== false) {
          actions.resize(colId, widthOf(colId) + step);
          // Focus stays on the header, so the new width has to be said.
          announce(fillLabel(locale, labels.resized, { name: column.header, width: latest.current.columnSizing[colId]! }));
        }
      } else if (event.key === 'ArrowDown') cell.querySelector<HTMLElement>('[data-grid-menu]')?.click();
      else return;
      event.preventDefault();
      return;
    }

    switch (event.key) {
      case 'ArrowUp':
        go(rowAt - 1, colAt);
        break;
      case 'ArrowDown':
        go(rowAt + 1, colAt);
        break;
      case 'ArrowLeft':
        go(rowAt, colAt + (rtl ? 1 : -1));
        break;
      case 'ArrowRight':
        go(rowAt, colAt + (rtl ? -1 : 1));
        break;
      case 'Home':
        go(command ? 0 : rowAt, 0);
        break;
      case 'End':
        go(command ? rowKeys.length - 1 : rowAt, colIds.length - 1);
        break;
      case 'PageUp':
        go(Math.max(1, rowAt - page), colAt);
        break;
      case 'PageDown':
        go(rowAt + page, colAt);
        break;
      case 'F2':
      case 'Enter': {
        if (inside) return;
        if (rowKey === HEAD) {
          if (event.key === 'F2') cell.querySelector<HTMLElement>('[data-grid-tool]')?.focus();
          else if (colId === SELECT) cell.querySelector<HTMLElement>('[role="checkbox"]')?.click();
          else if (column && column.sortable !== false) sort(colId, { multi: event.shiftKey, keyboard: true });
          break;
        }
        if (!item) return;
        if (item.row.getIsGrouped()) toggleExpanded(item.row, false);
        else if (column && canEdit(item.row, column)) {
          if (column.type === 'boolean') commit(item.row, colId, !column.accessor(item.row.original));
          else setEditing({ row: rowKey, col: colId });
        } else {
          const first = cell.querySelector<HTMLElement>('a[href], button, [role="checkbox"], input, select, textarea, [tabindex]');
          if (!first) return;
          first.focus();
          if (colId === SELECT || colId === EXPAND) first.click();
        }
        break;
      }
      case ' ': {
        if (inside) return;
        if (rowKey === HEAD) {
          if (colId === SELECT) cell.querySelector<HTMLElement>('[role="checkbox"]')?.click();
          else if (column && column.sortable !== false) sort(colId, { multi: event.shiftKey, keyboard: true });
          break;
        }
        if (!item) return;
        if (column?.type === 'boolean' && canEdit(item.row, column)) commit(item.row, colId, !column.accessor(item.row.original));
        else if (selectable) selectRow(item.row, !item.row.getIsSelected(), event.shiftKey);
        else if (item.row.getIsGrouped()) toggleExpanded(item.row, false);
        break;
      }
      default: {
        // Typing on an editable cell replaces its value.
        if (inside || command || event.altKey || event.key.length !== 1 || !item || !column || !canEdit(item.row, column)) return;
        if (column.type !== undefined && column.type !== 'text' && column.type !== 'number') return;
        setEditing({ row: rowKey, col: colId, initial: event.key });
      }
    }
    event.preventDefault();
  };

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useLayoutEffect(() => {
    const target = focusNext.current;
    if (target) {
      const cell = cellAt(target.row, target.col);
      if (cell) {
        focusNext.current = null;
        cell.focus();
      }
    }
    // One tab stop: what is inside the cells is reached with Enter.
    for (const element of grid.current?.querySelectorAll<HTMLElement>('[data-row] :is(a[href], button, input, select, textarea, [tabindex])') ?? []) {
      if (!element.closest('[data-editing]')) element.tabIndex = -1;
    }
  });

  // Results are said once the typing has stopped.
  const query = JSON.stringify([state.columnFilters, state.globalFilter]);
  const said = useRef(query);
  const sayRows = useEffectEvent(() => announce(fillLabel(locale, labels.rows, { count: filteredCount })));
  useEffect(() => {
    if (said.current === query || loading) return;
    const timer = setTimeout(() => {
      said.current = query;
      sayRows();
    }, 500);
    return () => clearTimeout(timer);
  }, [query, filteredCount, loading]);

  useEffect(() => {
    if (loading) announce(labels.loading);
  }, [loading, labels.loading]);

  /* ----------------------------------------------------------------- render */

  const skeleton = loading && data.length === 0;
  const filtered = state.columnFilters.some((filter) => isActive(filter.value)) || state.globalFilter !== '';
  const offset = paged ? state.pagination.pageIndex * state.pagination.pageSize : 0;
  const filler = <td role="none" aria-hidden="true" data-slot="data-grid-filler" className="p-0!" />;
  /** The filler sits before the end-pinned columns, so those reach the edge. */
  const fillerAt = start.length + center.length;

  const tabStop = (row: string, col: string): 0 | -1 =>
    row === activeRow && (col === activeCol || col === '*') ? 0 : -1;
  const cellProps = (row: string, col: string) => ({
    'data-row': row,
    'data-col': col,
    tabIndex: tabStop(row, col),
    onFocus: () => {
      if (col === '*' ? active.row !== row : active.row !== row || active.col !== col) {
        setActive({ row, col: col === '*' ? activeCol : col });
      }
    },
  });
  const edgeClass = (id: string): string | undefined => {
    const pin = offsets.get(id);
    if (!pin?.edge) return undefined;
    return pin.side === 'start'
      ? 'shadow-[2px_0_0_var(--background)] rtl:shadow-[-2px_0_0_var(--background)]'
      : 'shadow-[-2px_0_0_var(--background)] rtl:shadow-[2px_0_0_var(--background)]';
  };

  const headCell = (column: (typeof leaves)[number], index: number) => {
    const id = column.id;
    const own = byId.get(id);
    const sortIndex = state.sorting.findIndex((entry) => entry.id === id);
    const sorted = sortIndex < 0 ? false : state.sorting[sortIndex]!.desc ? 'desc' : 'asc';
    const group = own ? neighbours(id) : [];
    return (
      <th
        key={id}
        role="columnheader"
        scope="col"
        aria-colindex={index + 1}
        aria-sort={sortIndex === 0 ? (sorted === 'desc' ? 'descending' : 'ascending') : undefined}
        aria-label={own?.header}
        data-slot="data-grid-head"
        data-pinned={offsets.get(id)?.side}
        data-numeric={own?.type === 'number' ? '' : undefined}
        className={cn('group/head', edgeClass(id))}
        style={{ height: headHeight, ...pinStyle(id) }}
        {...cellProps(HEAD, id)}
      >
        {id === SELECT ? (
          <Checkbox
            aria-label={labels.selectAll}
            checked={table.getIsAllRowsSelected() && selectedCount > 0}
            indeterminate={selectedCount > 0 && !table.getIsAllRowsSelected()}
            onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
          />
        ) : id === EXPAND ? (
          <span className="sr-only">{labels.expand}</span>
        ) : own ? (
          <HeaderContent
            column={own}
            sorted={sorted}
            sortPlace={state.sorting.length > 1 ? sortIndex + 1 : 0}
            filterValue={state.columnFilters.find((filter) => filter.id === id)?.value}
            pinned={pinOf(id)}
            grouped={state.grouping.includes(id)}
            width={widthOf(id)}
            canMoveEarlier={group.indexOf(id) > 0}
            canMoveLater={group.indexOf(id) < group.length - 1}
            labels={labels}
            actions={actions}
            compact={compact}
          />
        ) : null}
      </th>
    );
  };

  const bodyCell = (row: Row<Features, TData>, id: string, index: number) => {
    const column = byId.get(id);
    const shared = {
      'aria-colindex': index + 1,
      'data-slot': 'data-grid-cell',
      'data-pinned': offsets.get(id)?.side,
      style: { height: rowHeight, ...pinStyle(id) },
      ...cellProps(row.id, id),
    };
    if (id === SELECT) {
      return (
        <td
          key={id}
          role="gridcell"
          {...shared}
          className={edgeClass(id)}
          onClickCapture={(event) => {
            shift.current = event.shiftKey;
          }}
        >
          <Checkbox
            aria-label={fillLabel(locale, labels.selectRow, { name: nameOf(row) })}
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            onCheckedChange={(checked) => selectRow(row, checked, shift.current)}
          />
        </td>
      );
    }
    if (id === EXPAND) {
      const open = row.getIsExpanded();
      return (
        <td key={id} role="gridcell" {...shared} className={cn('px-2.5!', edgeClass(id))}>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-expanded={open}
            aria-label={fillLabel(locale, open ? labels.collapseRow : labels.expandRow, { name: nameOf(row) })}
            onClick={(event) => toggleExpanded(row, event.detail > 0)}
          >
            <ChevronRightIcon
              aria-hidden="true"
              className={cn('transition-[rotate] duration-150 motion-reduce:transition-none rtl:-scale-x-100', open && 'rotate-90 rtl:-rotate-90')}
            />
          </Button>
        </td>
      );
    }
    if (!column) return null;
    const value = column.accessor(row.original);
    const editable = canEdit(row, column);
    const isEditing = editing?.row === row.id && editing.col === id && editable;
    const saving = pending.has(`${row.id} ${id}`);
    let content: ReactNode = column.cell ? column.cell(value, row.original) : formatValue(column, value, locale, words);
    if (column.type === 'boolean' && editable) {
      content = (
        <Checkbox aria-label={column.header} checked={Boolean(value)} onCheckedChange={(checked) => commit(row, id, checked)} />
      );
    }
    const Cell = column.rowHeader ? 'th' : 'td';
    return (
      <Cell
        key={id}
        {...shared}
        role={column.rowHeader ? 'rowheader' : 'gridcell'}
        scope={column.rowHeader ? 'row' : undefined}
        aria-readonly={onCellEdit && !editable ? true : undefined}
        aria-busy={saving || undefined}
        data-numeric={column.type === 'number' ? '' : undefined}
        data-editable={editable ? '' : undefined}
        data-editing={isEditing ? '' : undefined}
        className={cn(column.rowHeader && 'font-medium', editable && 'cursor-text', saving && 'opacity-60', edgeClass(id))}
        onDoubleClick={() => {
          if (editable && column.type !== 'boolean') setEditing({ row: row.id, col: id });
        }}
      >
        {isEditing ? (
          <CellEditor
            column={column}
            row={row.original}
            initial={editing.initial}
            notNumber={labels.notNumber}
            onDone={(next, move) => finishEdit(row, id, next, move)}
          />
        ) : (
          content
        )}
      </Cell>
    );
  };

  const groupRow = (row: Row<Features, TData>) => {
    const column = byId.get(row.groupingColumnId ?? '');
    const value = column ? formatValue(column, column.accessor(row.getLeafRows()[0]!.original), locale, words) : '';
    const count = row.getLeafRows().filter((leaf) => !leaf.getIsGrouped()).length;
    const open = row.getIsExpanded();
    return (
      <td
        role="gridcell"
        colSpan={colIds.length + 1}
        aria-colindex={1}
        data-slot="data-grid-group"
        style={{ height: rowHeight }}
        {...cellProps(row.id, '*')}
      >
        <div className="sticky inset-s-3 flex w-fit items-center gap-2" style={{ paddingInlineStart: row.depth * 20 }}>
          {selectable ? (
            <Checkbox
              aria-label={fillLabel(locale, labels.selectRow, { name: value })}
              checked={row.getIsAllSubRowsSelected()}
              indeterminate={!row.getIsAllSubRowsSelected() && row.getIsSomeSelected()}
              onCheckedChange={(checked) => row.toggleSelected(checked)}
            />
          ) : null}
          <button
            type="button"
            aria-expanded={open}
            onClick={(event) => toggleExpanded(row, event.detail > 0)}
            className="sn-focus flex cursor-pointer items-center gap-2 rounded-sm font-medium"
          >
            <ChevronRightIcon
              aria-hidden="true"
              className={cn('size-4 transition-[rotate] duration-150 motion-reduce:transition-none rtl:-scale-x-100', open && 'rotate-90 rtl:-rotate-90')}
            />
            <span className="text-muted-foreground">{column?.header}</span>
            {value}
          </button>
          <span className="rounded-sm border border-transparent bg-secondary px-1.5 text-xs tabular-nums text-secondary-foreground">
            {format(count)}
          </span>
        </div>
      </td>
    );
  };

  const renderRow = (item: Item<TData>, index: number): ReactNode => {
    const { row } = item;
    const isSelected = selectable && !item.detail && (row.getIsGrouped() ? row.getIsAllSubRowsSelected() : row.getIsSelected());
    return (
      <tr
        key={item.key}
        role="row"
        ref={virtual ? virtualizer.measureElement : undefined}
        data-index={index}
        data-key={item.key}
        data-slot="data-grid-row"
        data-state={isSelected ? 'selected' : undefined}
        aria-selected={selectable && !item.detail ? isSelected : undefined}
        aria-rowindex={offset + index + 2}
      >
        {item.detail ? (
          <td role="gridcell" colSpan={colIds.length + 1} aria-colindex={1} data-slot="data-grid-detail" className="whitespace-normal!" {...cellProps(item.key, '*')}>
            <div
              className="sticky inset-s-0 p-3 transition-[opacity,translate] duration-150 starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0"
              style={{ width: box.width || undefined }}
            >
              {renderDetail?.(row.original)}
            </div>
          </td>
        ) : row.getIsGrouped() ? (
          groupRow(row)
        ) : (
          <>
            {colIds.slice(0, fillerAt).map((id, at) => bodyCell(row, id, at))}
            {filler}
            {colIds.slice(fillerAt).map((id, at) => bodyCell(row, id, fillerAt + at))}
          </>
        )}
      </tr>
    );
  };

  const spacer = (key: string, height: number) => (
    <tr key={key} role="none" aria-hidden="true" data-slot="data-grid-spacer">
      <td colSpan={colIds.length + 1} style={{ height, padding: 0, backgroundImage: 'none' }} />
    </tr>
  );

  let body: ReactNode;
  if (error) body = null;
  else if (skeleton) {
    body = Array.from({ length: Math.min(pageSize ?? 8, 8) }, (_, line) => (
      <tr key={line} aria-hidden="true" data-slot="data-grid-skeleton">
        {Array.from({ length: colIds.length + 1 }, (_, at) => (
          <td key={at} style={{ height: rowHeight }}>
            {at < colIds.length + (fillerAt < colIds.length ? 1 : 0) && at !== fillerAt ? (
              <Skeleton className="h-3" style={{ width: `${45 + ((line * 7 + at * 13) % 45)}%` }} />
            ) : null}
          </td>
        ))}
      </tr>
    ));
  } else if (virtual) {
    const rows: ReactNode[] = [];
    let reached = headHeight;
    for (const shown of virtualItems) {
      const item = items[shown.index];
      if (!item) continue;
      if (shown.start - reached > 0.5) rows.push(spacer(`space-${shown.index}`, shown.start - reached));
      rows.push(renderRow(item, shown.index));
      reached = shown.end;
    }
    const rest = virtualizer.getTotalSize() + headHeight - reached;
    if (rest > 0.5) rows.push(spacer('space-end', rest));
    body = rows;
  } else body = items.map(renderRow);

  const nothing = !skeleton && !error && items.length === 0 && !loading;

  return (
    <div data-slot="data-grid" data-density={density} className={cn('flex w-full min-w-0 flex-col gap-3 text-foreground', className)}>
      {toolbar ? (
        <Toolbar
          search={state.globalFilter}
          onSearch={(value) => patch({ globalFilter: value, pagination: firstPage() })}
          columns={columns.map((column) => ({
            id: column.id,
            header: column.header,
            visible: state.columnVisibility[column.id] !== false,
            hideable: column.hideable !== false,
          }))}
          onVisible={(id, visible) => patch({ columnVisibility: { ...latest.current.columnVisibility, [id]: visible } })}
          grouping={state.grouping.map((id) => ({ id, header: byId.get(id)?.header ?? id }))}
          onUngroup={group}
          filtered={filtered}
          onClearFilters={() => patch({ columnFilters: [], globalFilter: '', pagination: firstPage() })}
          density={density}
          onDensity={(next) => patch({ density: next })}
          onExport={exportRows}
          labels={labels}
        >
          {toolbarActions}
        </Toolbar>
      ) : null}

      <div className="min-w-0">
        <div
          ref={scroller}
          data-slot="data-grid-scroller"
          className={cn('relative w-full overflow-auto rounded-lg', scrollClassName ?? 'max-h-120')}
          style={{ scrollPaddingTop: headHeight, scrollPaddingInlineStart: startWidth }}
        >
          <table
            ref={grid}
            role="grid"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-rowcount={rowTotal + 1}
            aria-colcount={colIds.length}
            aria-multiselectable={selectable || undefined}
            aria-busy={loading || undefined}
            data-slot="data-grid-table"
            data-sticky=""
            className="snitt-table snitt-grid text-sm"
            style={{ width: `max(100%, ${total}px)` }}
            onKeyDown={onKeyDown}
          >
            <colgroup>
              {leaves.map((column, index) => (
                <Fragment key={column.id}>
                  {index === fillerAt ? <col key="filler" /> : null}
                  <col style={{ width: widthOf(column.id) }} />
                </Fragment>
              ))}
              {fillerAt === leaves.length ? <col /> : null}
            </colgroup>
            <thead role="rowgroup">
              <tr role="row" aria-rowindex={1}>
                {leaves.slice(0, fillerAt).map(headCell)}
                <th role="none" aria-hidden="true" data-slot="data-grid-filler" className="p-0!" />
                {leaves.slice(fillerAt).map((column, index) => headCell(column, fillerAt + index))}
              </tr>
            </thead>
            <tbody role="rowgroup" className={cn('transition-opacity duration-150', loading && !skeleton && 'opacity-60')}>
              {body}
            </tbody>
          </table>
          {error ? (
            <Empty className="sticky inset-s-0">
              <EmptyArt name="error" />
              <EmptyTitle>{labels.errorTitle}</EmptyTitle>
              <EmptyDescription>{error}</EmptyDescription>
              {onRetry ? (
                <EmptyActions>
                  <Button variant="outline" onClick={onRetry}>
                    {labels.retry}
                  </Button>
                </EmptyActions>
              ) : null}
            </Empty>
          ) : nothing ? (
            filtered ? (
              <Empty className="sticky inset-s-0">
                <EmptyArt name="search" />
                <EmptyTitle>{labels.noMatchTitle}</EmptyTitle>
                <EmptyDescription>{labels.noMatchText}</EmptyDescription>
                <EmptyActions>
                  <Button variant="outline" onClick={() => patch({ columnFilters: [], globalFilter: '', pagination: firstPage() })}>
                    {labels.clearFilters}
                  </Button>
                </EmptyActions>
              </Empty>
            ) : (
              (empty ?? (
                <Empty className="sticky inset-s-0">
                  <EmptyArt name="start" />
                  <EmptyTitle>{labels.emptyTitle}</EmptyTitle>
                  <EmptyDescription>{labels.emptyText}</EmptyDescription>
                </Empty>
              ))
            )
          ) : null}
        </div>
      </div>

      {paged || selectable ? (
        <div data-slot="data-grid-footer" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm text-muted-foreground tabular-nums">
            {selectedCount > 0
              ? fillLabel(locale, labels.selectedOf, { selected: selectedCount, count: manual ? filteredCount : data.length })
              : fillLabel(locale, labels.rows, { count: filteredCount })}
          </p>
          {paged ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:w-auto">
              <PaginationPageSize
                value={state.pagination.pageSize}
                options={[...new Set([...pageSizeOptions, state.pagination.pageSize])].sort((a, b) => a - b)}
                onValueChange={(value) => patch({ pagination: { pageIndex: 0, pageSize: value } })}
              />
              {/* The pages shrink to “Page 3 of 12” when this box is narrow. */}
              <div className="w-full min-w-0 sm:w-88">
                <PaginationBar
                  page={state.pagination.pageIndex + 1}
                  pageCount={pageCount}
                  onPageChange={(next) => {
                    patch({ pagination: { ...latest.current.pagination, pageIndex: next - 1 } });
                    scroller.current?.scrollTo({ top: 0 });
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {selectionActions ? (
        <ActionBar count={selectedCount} onClear={() => patch({ rowSelection: {} })}>
          <ActionBarCount />
          {selectionActions(selected, () => patch({ rowSelection: {} }))}
        </ActionBar>
      ) : null}
    </div>
  );
}

export { DataGrid, dataGridColumns };
export type { DataGridColumn, DataGridColumnOptions, DataGridColumnType, DataGridLabels, DataGridOption, DataGridState };
