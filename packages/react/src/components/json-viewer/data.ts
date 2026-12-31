/** Reading any value as a tree: its rows, its matches and its paths. */
import { highlightRanges } from '../highlight/highlight.tsx';

export type JsonKind = 'string' | 'number' | 'boolean' | 'null' | 'object' | 'array' | 'other';
export type JsonPath = (string | number)[];

/** More children than this are grouped by hundreds, so a long array stays quick. */
export const CHUNK = 100;
/** A string longer than this can be unfolded. */
export const LONG = 60;

export function kindOf(value: unknown): JsonKind {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string' || value instanceof Date) return 'string';
  if (typeof value === 'number' || typeof value === 'bigint') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (Array.isArray(value) || value instanceof Set) return 'array';
  return typeof value === 'object' ? 'object' : 'other';
}

export const isContainer = (kind: JsonKind): boolean => kind === 'object' || kind === 'array';

/** The text of a string or a date. */
export const textOf = (value: unknown): string =>
  value instanceof Date ? (Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString()) : String(value);

export function entriesOf(value: unknown): [string | number, unknown][] {
  if (Array.isArray(value) || value instanceof Set) return [...value].map((item, index) => [index, item]);
  if (value instanceof Map) return [...value].map(([key, item]) => [String(key), item]);
  return Object.entries(value as object);
}

export function countOf(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (value instanceof Set || value instanceof Map) return value.size;
  return Object.keys(value as object).length;
}

export interface JsonRow {
  id: string;
  path: JsonPath;
  /** The key or index. Null at the top and for a group. */
  name: string | number | null;
  value: unknown;
  kind: JsonKind;
  level: number;
  position: number;
  size: number;
  branch: boolean;
  open: boolean;
  /** First and last index, for a group of a long list. */
  range?: [number, number];
  circular?: boolean;
}

export const idOf = (path: JsonPath, range?: [number, number]): string =>
  range ? `${JSON.stringify(path)}${range[0]}-${range[1]}` : JSON.stringify(path);

/** How many items go in one group, for a list of this length. */
function stepFor(length: number): number {
  let step = CHUNK;
  while (length / step > CHUNK) step *= CHUNK;
  return step;
}

/** Whether a row is open, given how deep it is and whether it is a group of a long list. */
export type IsOpen = (id: string, depth: number, kind: JsonKind, group: boolean) => boolean;

export function rowsOf(data: unknown, isOpen: IsOpen): JsonRow[] {
  const rows: JsonRow[] = [];
  const above = new Set<unknown>();

  const visit = (value: unknown, path: JsonPath, name: JsonRow['name'], level: number, position: number, size: number): void => {
    const kind = kindOf(value);
    const container = isContainer(kind);
    const circular = container && above.has(value);
    const branch = container ? !circular && countOf(value) > 0 : kind === 'string' && textOf(value).length > LONG;
    const id = idOf(path);
    const open = branch && isOpen(id, level - 1, kind, false);
    rows.push({ id, path, name, value, kind, level, position, size, branch, open, circular });
    if (!open || !container) return;
    above.add(value);
    const list = entriesOf(value);
    group(value, list, path, level + 1, 0, list.length);
    above.delete(value);
  };

  const group = (parent: unknown, list: [string | number, unknown][], path: JsonPath, level: number, from: number, to: number): void => {
    const length = to - from;
    if (length <= CHUNK) {
      for (let index = from; index < to; index++) {
        const [key, value] = list[index] as [string | number, unknown];
        visit(value, [...path, key], key, level, index - from + 1, length);
      }
      return;
    }
    const step = stepFor(length);
    const size = Math.ceil(length / step);
    for (let start = from, position = 1; start < to; start += step, position++) {
      const end = Math.min(to, start + step);
      const range: [number, number] = [start, end - 1];
      const id = idOf(path, range);
      const open = isOpen(id, level - 1, 'array', true);
      rows.push({ id, path, name: null, value: parent, kind: kindOf(parent), level, position, size, branch: true, open, range });
      if (open) group(parent, list, path, level + 1, start, end);
    }
  };

  if (data !== undefined) visit(data, [], null, 1, 1, 1);
  return rows;
}

/** Where the words occur in keys and values, in the order the tree shows them. */
export function findMatches(data: unknown, query: string, limit = 1000): JsonPath[] {
  const found: JsonPath[] = [];
  if (!query.trim()) return found;
  const above = new Set<unknown>();
  const has = (text: string): boolean => highlightRanges(text, query).length > 0;

  const visit = (value: unknown, path: JsonPath, name: string | number | null): void => {
    if (found.length >= limit) return;
    const kind = kindOf(value);
    const key = typeof name === 'string' && has(name);
    if (isContainer(kind)) {
      if (key) found.push(path);
      if (above.has(value)) return;
      above.add(value);
      for (const [next, item] of entriesOf(value)) visit(item, [...path, next], next);
      above.delete(value);
    } else if (key || has(kind === 'string' ? textOf(value) : String(value))) found.push(path);
  };

  visit(data, [], null);
  return found;
}

/** Every row that has to be open for the value at `path` to be on screen. */
export function ancestorsOf(data: unknown, path: JsonPath): string[] {
  const ids: string[] = [];
  let value = data;
  for (let depth = 0; depth < path.length; depth++) {
    const at = path.slice(0, depth);
    ids.push(idOf(at));
    const list = entriesOf(value);
    const index = list.findIndex(([key]) => key === path[depth]);
    if (index < 0) break;
    let from = 0;
    let to = list.length;
    while (to - from > CHUNK) {
      const step = stepFor(to - from);
      from += Math.floor((index - from) / step) * step;
      to = Math.min(to, from + step);
      ids.push(idOf(at, [from, to - 1]));
    }
    value = list[index]![1];
  }
  return ids;
}

/** `$.lines[0].sku`, with brackets for keys that are not plain words. */
export function formatPath(root: string, path: JsonPath): string {
  return path.reduce<string>((text, part) => {
    if (typeof part === 'number') return `${text}[${part}]`;
    return /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(part) ? `${text}.${part}` : `${text}[${JSON.stringify(part)}]`;
  }, root);
}

/** What JSON can hold. A value that contains itself is written as `[Circular]`. */
function plain(value: unknown, above: Set<unknown>): unknown {
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date || !isContainer(kindOf(value))) return value;
  if (above.has(value)) return '[Circular]';
  above.add(value);
  const result = Array.isArray(value) || value instanceof Set
    ? [...value].map((item) => plain(item, above))
    : Object.fromEntries(entriesOf(value).map(([key, item]) => [key, plain(item, above)]));
  above.delete(value);
  return result;
}

/** What goes on the clipboard: a string as it is, anything else as JSON. */
export function copyText(row: Pick<JsonRow, 'value' | 'kind' | 'range'>): string {
  let { value } = row;
  if (row.range) {
    const part = entriesOf(value).slice(row.range[0], row.range[1] + 1);
    value = row.kind === 'array' ? part.map(([, item]) => item) : Object.fromEntries(part);
  }
  if (typeof value === 'string' || value instanceof Date) return textOf(value);
  return JSON.stringify(plain(value, new Set()), null, 2) ?? String(value);
}
