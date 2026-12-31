import type { ReactNode } from 'react';
import { collator, dateFormat, numberFormat } from '../../lib/intl.ts';

export type DataGridColumnType = 'text' | 'number' | 'date' | 'select' | 'boolean';

export interface DataGridOption {
  value: string;
  label: string;
}

export interface DataGridColumnOptions<TData, TValue> {
  /** The column name. It is shown in the header, in menus and in the export. */
  header: string;
  /** Decides alignment, sorting, the filter and the editor. */
  type?: DataGridColumnType;
  /** The choices of a `select` column. */
  options?: DataGridOption[];
  /** How numbers and dates are written. */
  format?: Intl.NumberFormatOptions & Intl.DateTimeFormatOptions;
  /** Your own content for the cell. */
  cell?: (value: TValue, row: TData) => ReactNode;
  /** Starting width in pixels. */
  width?: number;
  minWidth?: number;
  sortable?: boolean;
  filterable?: boolean;
  resizable?: boolean;
  hideable?: boolean;
  /** Whether rows can be grouped by it. On for `select` and `boolean`. */
  groupable?: boolean;
  /** Lets people change the value. Needs `onCellEdit` on the grid. */
  editable?: boolean | ((row: TData) => boolean);
  /** Returns what is wrong with a new value, saying how to fix it. */
  validate?: (value: TValue, row: TData) => string | undefined;
  /** Names the row for screen readers. Use it on one column, such as the order number. */
  rowHeader?: boolean;
}

// `any`, so that columns of different value types fit in one list and a typed `cell` or `validate` can be written by hand.
// eslint-disable-next-line typescript/no-explicit-any
export interface DataGridColumn<TData> extends DataGridColumnOptions<TData, any> {
  id: string;
  accessor: (row: TData) => unknown;
}

/**
 * Makes typed columns. `column('total', …)` knows that `total` is a number, and
 * `column.computed('name', (row) => …)` is for values that are not a field.
 */
export function dataGridColumns<TData>() {
  function column<Key extends keyof TData & string>(
    key: Key,
    options: DataGridColumnOptions<TData, TData[Key]>,
  ): DataGridColumn<TData> {
    return { ...(options as DataGridColumnOptions<TData, unknown>), id: key, accessor: (row) => row[key] };
  }
  column.computed = <Value>(
    id: string,
    accessor: (row: TData) => Value,
    options: DataGridColumnOptions<TData, Value>,
  ): DataGridColumn<TData> => ({ ...(options as DataGridColumnOptions<TData, unknown>), id, accessor });
  return column;
}

export const WIDTHS: Record<DataGridColumnType, number> = { text: 180, number: 120, date: 140, select: 128, boolean: 104 };

export interface YesNo {
  yes: string;
  no: string;
}

/** A typed number, with the signs that the locale puts between thousands and before decimals. */
export function parseNumber(text: string, locale: string): number {
  const bare = text.replace(/\s/g, '').replace('\u2212', '-');
  const comma = numberFormat(locale).format(1.5).includes(',');
  // Only whole groups of three count as thousands, so “1,5” still means one and a half.
  const thousands = comma ? /^-?\d{1,3}(\.\d{3})+(,\d*)?$/ : /^-?\d{1,3}(,\d{3})+(\.\d*)?$/;
  const plain = thousands.test(bare) ? bare.replaceAll(comma ? '.' : ',', '') : bare;
  return Number(plain.replace(',', '.'));
}

/** The value as people read it. Search, group names and the export use it too. */
export function formatValue<TData>(column: DataGridColumn<TData>, value: unknown, locale: string, words: YesNo): string {
  if (value === null || value === undefined || value === '') return '';
  switch (column.type) {
    case 'number':
      return typeof value === 'number' ? numberFormat(locale, column.format).format(value) : String(value);
    case 'date': {
      const time = Date.parse(`${String(value).slice(0, 10)}T00:00:00Z`);
      if (Number.isNaN(time)) return String(value);
      return dateFormat(locale, { ...(column.format ?? { dateStyle: 'medium' }), timeZone: 'UTC' }).format(time);
    }
    case 'select':
      return column.options?.find((option) => option.value === String(value))?.label ?? String(value);
    case 'boolean':
      return value ? words.yes : words.no;
    default:
      return String(value);
  }
}

export function compareValues<TData>(column: DataGridColumn<TData>, a: unknown, b: unknown, locale: string): number {
  if (a === b) return 0;
  // Nothing sorts first going up, so that gaps are easy to find.
  if (a === null || a === undefined || a === '') return -1;
  if (b === null || b === undefined || b === '') return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean') return Number(a) - Number(b);
  if (column.type === 'select') {
    const order = (value: unknown): number => column.options?.findIndex((option) => option.value === value) ?? 0;
    return order(a) - order(b);
  }
  return collator(locale, { numeric: true, sensitivity: 'base' }).compare(String(a), String(b));
}

/** Whether a row's value passes the filter of its column. */
export function passes(type: DataGridColumnType, value: unknown, filter: unknown, locale: string): boolean {
  if (type === 'number' || type === 'date') {
    const [from, to] = filter as [number | string | null, number | string | null];
    if (value === null || value === undefined || value === '') return false;
    const at = type === 'date' ? String(value).slice(0, 10) : Number(value);
    return (from === null || from === '' || at >= from) && (to === null || to === '' || at <= to);
  }
  if (type === 'select' || type === 'boolean') return (filter as string[]).includes(String(value));
  return String(value ?? '').toLocaleLowerCase(locale).includes(String(filter).toLocaleLowerCase(locale));
}

/** Whether a filter value narrows anything down. */
export function isActive(filter: unknown): boolean {
  if (Array.isArray(filter)) return filter.some((part) => part !== null && part !== '' && part !== undefined);
  return filter !== undefined && filter !== null && filter !== '';
}

/** A spreadsheet runs text that starts like a formula, so such text gets a quote in front. */
function csvField(value: unknown): string {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv<TData>(columns: DataGridColumn<TData>[], rows: TData[], locale: string, words: YesNo): string {
  const lines = [columns.map((column) => csvField(column.header))];
  for (const row of rows) {
    lines.push(
      columns.map((column) => {
        const value = column.accessor(row);
        // Numbers and ISO dates stay raw, so the spreadsheet can still count with them.
        return csvField(column.type === 'number' || column.type === 'date' ? value : formatValue(column, value, locale, words));
      }),
    );
  }
  return lines.map((line) => line.join(',')).join('\r\n');
}

export function download(name: string, csv: string): void {
  // The byte order mark is what makes spreadsheet programs read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name.endsWith('.csv') ? name : `${name}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
