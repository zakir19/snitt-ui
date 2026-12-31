'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { addDays, dayOfWeek, daysBetween, formatDay, startOfWeek, type DateString } from '../../lib/dates.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({
  less: 'Less',
  more: 'More',
  empty: 'No data for this period',
  noValue: 'No data',
});

export type HeatmapLabels = Partial<typeof defaultLabels>;

/** One hue, from barely there to full. Forced colours get the same steps in the text colour. */
const SHADES = [
  'bg-secondary forced-colors:bg-[Canvas] forced-colors:border-[GrayText]',
  'bg-[color-mix(in_oklab,var(--color-chart-1)_30%,var(--color-card))] forced-colors:bg-[color-mix(in_srgb,CanvasText_25%,Canvas)]',
  'bg-[color-mix(in_oklab,var(--color-chart-1)_52%,var(--color-card))] forced-colors:bg-[color-mix(in_srgb,CanvasText_50%,Canvas)]',
  'bg-[color-mix(in_oklab,var(--color-chart-1)_76%,var(--color-card))] forced-colors:bg-[color-mix(in_srgb,CanvasText_75%,Canvas)]',
  'bg-chart-1 forced-colors:bg-[CanvasText]',
] as const;

const shadeOf = (value: number, max: number): number =>
  value <= 0 || max <= 0 ? 0 : Math.min(SHADES.length - 1, Math.ceil((value / max) * (SHADES.length - 1)));

interface Cell {
  /** What the cell is about: a day, or a row and a column. */
  name: string;
  value: number | null;
}

interface Active {
  row: number;
  column: number;
  /** Keys jump, a pointer glides. */
  keyboard: boolean;
  /** A closed tooltip keeps its place and words while it fades. */
  open: boolean;
}

interface GridProps {
  label: string;
  rows: readonly { header: string; shown: boolean }[];
  /** Column headings, each over one or more columns. */
  columns: readonly { key: string; header: string; full: string; span: number; shown: boolean }[];
  /** By row, then column. `undefined` is outside the data: nothing is drawn. */
  cells: readonly (readonly (Cell | undefined)[])[];
  max: number;
  write: (value: number) => string;
  noValue: string;
  /** Cells share the width, instead of being small squares. */
  fill: boolean;
}

const headText = 'text-xs font-normal whitespace-nowrap text-muted-foreground';

/** The cells, their headings, the tooltip and the keyboard. Both heatmaps are this. */
function Grid({ label, rows, columns, cells, max, write, noValue, fill }: GridProps) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const shownBefore = useRef(false);
  const [active, setActive] = useState<Active | null>(null);
  const [current, setCurrent] = useState<{ row: number; column: number } | null>(null);

  const width = cells[0]?.length ?? 0;
  // The tab stop: where you were, else the newest day, or the first cell of a matrix.
  const start = useMemo(() => {
    const all = cells.flatMap((line, row) => line.map((cell, column) => ({ cell, row, column }))).filter((item) => item.cell);
    if (fill) return all[0];
    return all.sort((a, b) => a.column - b.column || a.row - b.row).at(-1);
  }, [cells, fill]);
  const stop = current && cells[current.row]?.[current.column] ? current : start;

  // A year does not fit: show the newest end of it.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (box && !fill) box.scrollLeft = (getComputedStyle(box).direction === 'rtl' ? -1 : 1) * box.scrollWidth;
  }, [fill, width]);

  const cellElement = (row: number, column: number): HTMLElement | null =>
    table.current?.querySelector<HTMLElement>(`[data-row="${row}"][data-column="${column}"]`) ?? null;

  const shown = active ? cells[active.row]?.[active.column] : undefined;
  const open = Boolean(active?.open && shown);
  const hide = (): void => setActive((now) => (now?.open ? { ...now, open: false } : now));
  const value = shown ? (shown.value === null ? noValue : write(shown.value)) : '';

  useLayoutEffect(() => {
    const box = root.current;
    const bubble = tip.current;
    const cell = active ? cellElement(active.row, active.column) : null;
    if (!box || !bubble) return;
    if (!active?.open || !cell) {
      shownBefore.current = false;
      return;
    }
    const outer = box.getBoundingClientRect();
    const inner = cell.getBoundingClientRect();
    const middle = inner.left + inner.width / 2 - outer.left - bubble.offsetWidth / 2;
    const x = Math.max(0, Math.min(outer.width - bubble.offsetWidth, middle));
    const y = inner.top - outer.top - bubble.offsetHeight - 6;
    // It glides from cell to cell, but appears where it is wanted.
    bubble.style.transitionProperty = shownBefore.current && !active.keyboard ? '' : 'opacity';
    bubble.style.translate = `${x}px ${y}px`;
    shownBefore.current = true;
  });

  // Escape puts the tooltip away even when only the pointer brought it.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      // Inside a dialog, the first press closes only the tooltip.
      event.stopPropagation();
      setActive((now) => now && { ...now, open: false });
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open]);

  const moveTo = (row: number, column: number): boolean => {
    if (!cells[row]?.[column]) return false;
    setCurrent({ row, column });
    setActive({ row, column, keyboard: true, open: true });
    const cell = cellElement(row, column);
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return true;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableCellElement>, row: number, column: number): void => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const side = event.key === 'ArrowRight' ? (rtl ? -1 : 1) : event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
    const vertical = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    const columnsWith = (line: number): number[] => (cells[line] ?? []).flatMap((cell, index) => (cell ? [index] : []));
    // Alt or Command with an arrow is the browser's own, such as going back.
    if (event.altKey || ((side || vertical) && (event.metaKey || event.ctrlKey))) return;
    if (side) moveTo(row, column + side);
    else if (vertical) moveTo(row + vertical, column);
    else if (event.key === 'Home') {
      const line = event.ctrlKey || event.metaKey ? cells.findIndex((_, index) => columnsWith(index).length > 0) : row;
      moveTo(line, columnsWith(line)[0] ?? column);
    } else if (event.key === 'End') {
      const line = event.ctrlKey || event.metaKey ? cells.findLastIndex((_, index) => columnsWith(index).length > 0) : row;
      moveTo(line, columnsWith(line).at(-1) ?? column);
    } else return;
    event.preventDefault();
  };

  const onPointerLeave = (event: PointerEvent): void => {
    // A finger lifts right after it lands, and should not take the tooltip with it.
    if (event.pointerType === 'mouse') hide();
  };

  return (
    <div ref={root} className="relative min-w-0">
      <div ref={scroller} data-slot="heatmap-scroller" className="relative overflow-x-auto overscroll-x-contain py-1 pe-1" onScroll={hide}>
        <table ref={table} role="grid" aria-label={label} className={cn('border-separate border-spacing-0', fill && 'w-full')} onPointerLeave={onPointerLeave}>
          <thead>
            <tr>
              <td className="sticky inset-s-0 z-2 bg-(--heatmap-surface,var(--background))" />
              {columns.map((column) => (
                <th key={column.key} scope="col" colSpan={column.span} className={cn('relative h-5 p-0 align-bottom', headText, fill ? 'px-0.5 pb-1 text-center' : 'text-start')}>
                  <span className="sr-only">{column.full}</span>
                  {/* Out of the flow on a calendar, so a month name never widens its weeks. */}
                  {column.shown ? (
                    <span aria-hidden="true" className={cn(!fill && 'absolute inset-s-px bottom-1')}>
                      {column.header}
                    </span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((head, row) => (
              <tr key={head.header}>
                <th scope="row" className={cn('sticky inset-s-0 z-2 max-w-32 truncate bg-(--heatmap-surface,var(--background)) p-0 pe-2 text-start', fill && 'w-px', headText)}>
                  <span className={cn(!head.shown && 'sr-only')}>{head.header}</span>
                </th>
                {(cells[row] ?? []).map((cell, column) => {
                  if (!cell) return <td key={column} className="p-px" />;
                  const on = open && active?.row === row && active.column === column;
                  return (
                    <td
                      key={column}
                      data-slot="heatmap-cell"
                      data-row={row}
                      data-column={column}
                      data-level={cell.value === null ? undefined : shadeOf(cell.value, max)}
                      data-active={on || undefined}
                      tabIndex={stop?.row === row && stop.column === column ? 0 : -1}
                      className={cn('group/cell p-px outline-none', fill && 'min-w-6')} // lint-ok: outline - the square inside draws the ring
                      onKeyDown={(event) => onKeyDown(event, row, column)}
                      onFocus={(event) => {
                        setCurrent({ row, column });
                        if (event.currentTarget.matches(':focus-visible')) setActive({ row, column, keyboard: true, open: true });
                      }}
                      onBlur={(event) => {
                        // Moving to another cell is not leaving: its own handler has the tooltip.
                        if (!table.current?.contains(event.relatedTarget)) hide();
                      }}
                      onPointerEnter={(event) => event.pointerType === 'mouse' && setActive({ row, column, keyboard: false, open: true })}
                      onPointerDown={() => setActive({ row, column, keyboard: false, open: true })}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'block rounded-[3px] border border-transparent forced-colors:forced-color-adjust-none',
                          '[transition:scale_120ms_var(--ease-snap),border-radius_120ms_var(--ease-snap),background-color_200ms_ease] motion-reduce:transition-[background-color]',
                          fill
                            ? 'h-8 w-full in-[tr:first-child>td:first-of-type]:rounded-ss-lg in-[tr:first-child>td:last-child]:rounded-se-lg in-[tr:last-child>td:first-of-type]:rounded-es-lg in-[tr:last-child>td:last-child]:rounded-ee-lg'
                            : 'size-3.5 pointer-coarse:size-5',
                          cell.value === null ? 'border-input border-dashed' : SHADES[shadeOf(cell.value, max)],
                          // The one you are on comes loose from the block.
                          'group-data-active/cell:relative group-data-active/cell:z-1 group-data-active/cell:outline-2 group-data-active/cell:outline-offset-1 group-data-active/cell:outline-foreground',
                          fill ? 'group-data-active/cell:scale-108 group-data-active/cell:rounded-xl!' : 'group-data-active/cell:scale-135 group-data-active/cell:rounded-full!',
                          'group-focus-visible/cell:outline-2 group-focus-visible/cell:outline-offset-1 group-focus-visible/cell:outline-ring motion-reduce:group-data-active/cell:scale-100',
                        )}
                      />
                      <span className="sr-only">{`${cell.name}: ${cell.value === null ? noValue : write(cell.value)}`}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div
        ref={tip}
        data-slot="heatmap-tooltip"
        aria-hidden="true"
        style={{ left: 0, top: 0 }}
        className={cn(
          'pointer-events-none absolute z-10 w-max max-w-full rounded-lg border border-transparent bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-lg',
          '[transition:translate_var(--spring-press),opacity_100ms_ease] motion-reduce:transition-opacity',
          open ? 'opacity-100' : 'opacity-0',
        )}
      >
        <div className="font-medium tabular-nums">{value}</div>
        <div className="text-muted-foreground">{shown?.name}</div>
      </div>
    </div>
  );
}

interface HeatmapSharedProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Names the heatmap for screen readers, such as “Orders per day”. */
  label: string;
  /** Writes a value in the tooltip and the table, such as `(n) => `${n} orders``. */
  formatValue?: (value: number) => string;
  /** The value of the darkest step. Left out, the largest value there is. */
  max?: number;
  /** Replaces the built-in texts. */
  labels?: HeatmapLabels;
}

function Frame({
  text,
  max,
  write,
  empty,
  className,
  children,
  ...props
}: Omit<ComponentProps<'div'>, 'children'> & {
  text: typeof defaultLabels;
  max: number;
  write: (value: number) => string;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <div data-slot="heatmap" className={cn('flex max-w-full min-w-0 flex-col gap-2', className)} {...props}>
      {empty ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{text.empty}</p>
      ) : (
        <>
          {children}
          <div data-slot="heatmap-legend" className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground tabular-nums">
            <span>{`${text.less} (${write(0)})`}</span>
            <span aria-hidden="true" className="flex gap-0.5">
              {SHADES.map((shade, index) => (
                <span key={index} className={cn('size-3 rounded-[3px] border border-transparent forced-colors:forced-color-adjust-none', shade)} />
              ))}
            </span>
            <span>{`${text.more} (${write(max)})`}</span>
          </div>
        </>
      )}
    </div>
  );
}

export interface HeatmapProps extends HeatmapSharedProps {
  /** One entry per cell. Rows and columns keep the order in which they first appear. */
  data: readonly { row: string; column: string; value: number | null }[];
}

/** A matrix shaded by value, such as weekdays against hours. */
function Heatmap({ label, data, formatValue, max: fixedMax, labels, ...props }: HeatmapProps) {
  const locale = useLocale();
  const text = useLabels('heatmap', defaultLabels, labels);
  const write = formatValue ?? ((value: number): string => numberFormat(locale).format(value));
  const { rowNames, columnNames, cells, largest } = useMemo(() => {
    const rowNames = [...new Set(data.map((item) => item.row))];
    const columnNames = [...new Set(data.map((item) => item.column))];
    const found = new Map(data.map((item) => [`${item.row}\n${item.column}`, item.value]));
    const cells = rowNames.map((row) =>
      columnNames.map((column): Cell => ({ name: `${row}, ${column}`, value: found.get(`${row}\n${column}`) ?? null })),
    );
    return { rowNames, columnNames, cells, largest: data.reduce((most, item) => Math.max(most, item.value ?? 0), 0) };
  }, [data]);
  const max = fixedMax ?? largest;

  return (
    <Frame text={text} max={max} write={write} empty={!data.length} {...props}>
      <Grid
        label={label}
        rows={rowNames.map((header) => ({ header, shown: true }))}
        columns={columnNames.map((name) => ({ key: name, header: name, full: name, span: 1, shown: true }))}
        cells={cells}
        max={max}
        write={write}
        noValue={text.noValue}
        fill
      />
    </Frame>
  );
}

export interface CalendarHeatmapProps extends HeatmapSharedProps {
  /** One entry per day that has a value. Days without one count as nothing. */
  data: readonly { date: DateString; value: number }[];
  /** The first day shown. Left out, the earliest in the data. */
  from?: DateString;
  /** The last day shown. Left out, the latest in the data. */
  to?: DateString;
}

/** Ten years of weeks. A wider span is a mistake in the data, not something to draw. */
const MOST_DAYS = 3660;

/** Days of activity in weeks, shaded by how much happened. */
function CalendarHeatmap({ label, data, from, to, formatValue, max: fixedMax, labels, className, ...props }: CalendarHeatmapProps) {
  const locale = useLocale();
  const text = useLabels('heatmap', defaultLabels, labels);
  const write = formatValue ?? ((value: number): string => numberFormat(locale).format(value));

  const calendar = useMemo(() => {
    const dates = data.map((item) => item.date).sort();
    const first = from ?? dates[0];
    const last = to ?? dates.at(-1);
    if (!first || !last || last < first) return null;
    const begin = daysBetween(first, last) > MOST_DAYS ? addDays(last, -MOST_DAYS) : first;
    const found = new Map<string, number>();
    for (const item of data) found.set(item.date, (found.get(item.date) ?? 0) + item.value);
    const monday = startOfWeek(begin, locale);
    const weeks = Math.floor(daysBetween(monday, last) / 7) + 1;
    const days = Array.from({ length: weeks * 7 }, (_, index) => addDays(monday, index));
    const cells = Array.from({ length: 7 }, (_, row) =>
      Array.from({ length: weeks }, (_, week): Cell | undefined => {
        const day = days[week * 7 + row]!;
        if (day < begin || day > last) return undefined;
        return { name: formatDay(day, locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), value: found.get(day) ?? 0 };
      }),
    );
    const largest = cells.flat().reduce((most, cell) => Math.max(most, cell?.value ?? 0), 0);

    // A month's name sits over the weeks that start in it.
    const months: { key: string; day: string; span: number }[] = [];
    for (let week = 0; week < weeks; week += 1) {
      const monthDay = days[week * 7]! < begin ? begin : days[week * 7]!;
      const key = monthDay.slice(0, 7);
      const previous = months.at(-1);
      if (previous?.key === key) previous.span += 1;
      else months.push({ key, day: monthDay, span: 1 });
    }
    const rows = days.slice(0, 7).map((day) => ({
      header: formatDay(day, locale, { weekday: 'short' }),
      shown: dayOfWeek(day, locale) % 2 === 0,
    }));
    return { cells, months, rows, largest };
  }, [data, from, to, locale]);

  const max = fixedMax ?? calendar?.largest ?? 0;

  return (
    <Frame text={text} max={max} write={write} empty={!calendar} className={cn(calendar && 'w-fit', className)} {...props}>
      {calendar ? (
        <Grid
          label={label}
          rows={calendar.rows}
          columns={calendar.months.map((month) => ({
            key: month.key,
            header: formatDay(month.day, locale, { month: 'short' }),
            full: formatDay(month.day, locale, { month: 'long', year: 'numeric' }),
            span: month.span,
            // One or two weeks leave no room for a name.
            shown: month.span > 2,
          }))}
          cells={calendar.cells}
          max={max}
          write={write}
          noValue={text.noValue}
          fill={false}
        />
      ) : null}
    </Frame>
  );
}

export { CalendarHeatmap, Heatmap };
