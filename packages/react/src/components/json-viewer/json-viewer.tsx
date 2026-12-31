'use client';

import { CheckIcon, ChevronDownIcon, ChevronUpIcon, ChevronsDownUpIcon, ChevronsUpDownIcon, RouteIcon, XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { useClipboard } from '../../hooks/use-clipboard.ts';
import { useDebouncedValue } from '../../hooks/use-debounced-value.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { glideFrom, motion, travel } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { Button } from '../button/button.tsx';
import { Highlight, highlightRanges } from '../highlight/highlight.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { SearchField, type SearchFieldProps } from '../search-field/search-field.tsx';
import { Swap } from '../swap/swap.tsx';
import {
  ancestorsOf,
  copyText,
  countOf,
  entriesOf,
  findMatches,
  formatPath,
  idOf,
  isContainer,
  kindOf,
  LONG,
  rowsOf,
  textOf,
  type JsonPath,
  type JsonRow,
} from './data.ts';

/** How much of an unfolded string is drawn. Copy still takes all of it. */
const SHOWN = 5000;

const defaultLabels = defineLabels({
  name: 'JSON',
  empty: 'No data',
  search: 'Search keys and values',
  matches: { one: '{count} match', other: '{count} matches' },
  noMatches: 'No matches',
  position: '{index} of {count}',
  previous: 'Previous match',
  next: 'Next match',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  copyValue: 'Copy value',
  copyPath: 'Copy path',
  copiedValue: 'Value copied',
  copiedPath: 'Path copied',
  failed: 'Copy failed',
  keys: { one: '{count} key', other: '{count} keys' },
  items: { one: '{count} item', other: '{count} items' },
  range: 'Items {from} to {to}',
  more: { one: '{count} more character. Copy takes all of it.', other: '{count} more characters. Copy takes all of it.' },
  circular: 'Circular, the same as a parent',
});

export type JsonViewerLabels = typeof defaultLabels;

interface Folds {
  /** Containers less deep than this start open. */
  depth: number;
  chosen: ReadonlyMap<string, boolean>;
}

interface Viewer {
  labels: JsonViewerLabels;
  query: string;
  total: number;
  index: number;
  search: (query: string) => void;
  step: (by: number) => void;
  foldAll: (open: boolean) => void;
}

const ViewerContext = createContext<Viewer | null>(null);

function useViewer(part: string): Viewer {
  const viewer = use(ViewerContext);
  if (!viewer) throw new Error(`${part} has to be inside JsonViewer.`);
  return viewer;
}

/** One line that bends from pointing along to pointing down. */
function Chevron({ open }: { open: boolean }) {
  const path = open ? 'M4.5 6.25L8 9.75L11.5 6.25' : 'M6.25 4.5L9.75 8L6.25 11.5';
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5">
      <path
        d={path}
        style={{ d: `path("${path}")` }}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="[transition:d_var(--spring-press)] motion-reduce:transition-none"
      />
    </svg>
  );
}

/** A value in a few words, for the line of a closed branch. */
function glance(value: unknown): string {
  const kind = kindOf(value);
  if (kind === 'object') return '{…}';
  if (kind === 'array') return '[…]';
  if (kind === 'string') {
    const text = textOf(value);
    return JSON.stringify(text.length > 24 ? `${text.slice(0, 24)}…` : text);
  }
  return kind === 'other' ? 'ƒ' : String(value);
}

function previewOf(value: unknown, kind: JsonRow['kind']): string {
  const all = entriesOf(value);
  const shown = all.slice(0, 4).map(([key, item]) => (kind === 'array' ? glance(item) : `${key}: ${glance(item)}`));
  return `${shown.join(', ')}${all.length > 4 ? ', …' : ''}`;
}

interface RowProps {
  row: JsonRow;
  query: string;
  match: boolean;
  tabStop: boolean;
  labels: JsonViewerLabels;
  locale: string;
}

function Row({ row, query, match, tabStop, labels, locale }: RowProps) {
  const { kind, value, name, range, open } = row;
  const container = isContainer(kind) && !range;
  const long = kind === 'string' && row.branch;
  const count = container && !row.circular ? countOf(value) : 0;
  const summary = container ? fillLabel(locale, kind === 'array' ? labels.items : labels.keys, { count }) : '';
  const text = kind === 'string' ? textOf(value) : '';

  const mark = (content: string): ReactNode =>
    query ? (
      <Highlight query={query} markClassName={match ? 'bg-warning text-warning-foreground' : undefined}>
        {content}
      </Highlight>
    ) : (
      content
    );

  let shown: ReactNode;
  if (range) {
    shown = (
      <>
        <span aria-hidden="true" className="text-muted-foreground">{`[${range[0]} … ${range[1]}]`}</span>
        <span className="sr-only">{fillLabel(locale, labels.range, { from: range[0], to: range[1] })}</span>
      </>
    );
  } else if (row.circular) {
    shown = <span className="truncate text-muted-foreground italic">{labels.circular}</span>;
  } else if (container) {
    shown = (
      <>
        <span aria-hidden="true" className="shrink-0 whitespace-pre">
          {kind === 'array' ? '[ ]' : '{ }'}
        </span>
        <span className="shrink-0 self-center font-sans text-xs whitespace-nowrap text-muted-foreground">{summary}</span>
        {open || !count ? null : (
          <span aria-hidden="true" className="min-w-0 truncate text-muted-foreground">
            {previewOf(value, kind)}
          </span>
        )}
      </>
    );
  } else if (kind === 'string') {
    shown = long && open ? (
      <span className="min-w-0 wrap-anywhere whitespace-pre-wrap text-success-ink">
        "{mark(text.slice(0, SHOWN))}"
        {text.length > SHOWN ? (
          <span className="block font-sans text-xs text-muted-foreground">
            {fillLabel(locale, labels.more, { count: text.length - SHOWN })}
          </span>
        ) : null}
      </span>
    ) : (
      <span className="min-w-0 truncate text-success-ink">"{mark(JSON.stringify(text.slice(0, 200)).slice(1, -1))}"</span>
    );
  } else if (kind === 'number') {
    shown = <span className="min-w-0 truncate text-info-ink tabular-nums">{mark(String(value))}</span>;
  } else if (kind === 'boolean') {
    shown = <span className="font-medium text-warning-ink">{mark(String(value))}</span>;
  } else if (kind === 'null') {
    shown = <span className="text-muted-foreground italic">{mark(String(value))}</span>;
  } else {
    shown = <span className="text-muted-foreground italic">ƒ</span>;
  }

  return (
    <div
      role="treeitem"
      data-slot="json-viewer-row"
      data-json-row={row.id}
      data-kind={kind}
      data-match={match ? '' : undefined}
      aria-level={row.level}
      aria-posinset={row.position}
      aria-setsize={row.size}
      aria-expanded={row.branch ? open : undefined}
      tabIndex={tabStop ? 0 : -1}
      style={{ paddingInlineStart: `calc(var(--spacing) * ${Math.min(row.level - 1, 12) * 3.5 + 0.5})` }}
      className={cn(
        'sn-focus-inset relative flex min-h-7 min-w-0 shrink-0 items-start gap-1 rounded-md border border-transparent py-0.5 pe-2 leading-[1.375rem] pointer-coarse:min-h-11 pointer-coarse:py-2.5',
        'data-match:border-primary-edge forced-colors:border-[Canvas] forced-colors:data-json-current:border-[CanvasText] forced-colors:data-match:border-[Highlight]',
        row.branch && 'cursor-pointer',
        // An unfolded string takes the lines below its key, so the buttons never cover it.
        long && open ? 'flex-wrap' : 'data-json-current:pe-[4.5rem] pointer-coarse:data-json-current:pe-24',
      )}
    >
      <span aria-hidden="true" className="grid h-[1.375rem] w-4 shrink-0 place-items-center text-muted-foreground">
        {row.branch ? <Chevron open={open} /> : null}
      </span>
      {name === null ? null : (
        <span className="me-1 max-w-[45%] shrink-0 truncate">
          <span className={typeof name === 'number' ? 'text-muted-foreground tabular-nums' : 'font-medium'}>
            {typeof name === 'number' ? name : mark(name)}
          </span>
          <span className="text-muted-foreground">:</span>
        </span>
      )}
      <span className={cn('flex min-w-0 flex-1 items-start gap-2', long && open && 'basis-full ps-5')}>{shown}</span>
    </div>
  );
}

export interface JsonViewerProps extends ComponentProps<'div'> {
  /** Any value. Parsed JSON is the usual one. */
  data: unknown;
  /**
   * What copied paths start with, such as `order` for `order.lines[0]`.
   * @default '$'
   */
  name?: string;
  /**
   * How many levels start open.
   * @default 1
   */
  defaultExpandedDepth?: number;
  /** Replaces the built-in texts. */
  labels?: Partial<JsonViewerLabels>;
  /** A toolbar: `JsonViewerSearch` and `JsonViewerFold`. */
  children?: ReactNode;
}

/** Shows a JSON value as a tree to fold, search and copy from. */
function JsonViewer({
  data,
  name = '$',
  defaultExpandedDepth = 1,
  labels: own,
  className,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  ...props
}: JsonViewerProps) {
  const labels = useLabels('json-viewer', defaultLabels, own);
  const locale = useLocale();
  const [folds, setFolds] = useState<Folds>({ depth: defaultExpandedDepth, chosen: new Map() });
  const [find, setFind] = useState({ query: '', index: 0 });
  const [focused, setFocused] = useState<string | null>(null);
  const [took, setTook] = useState<'value' | 'path'>('value');
  const { status, copy } = useClipboard(1500);

  const rows = useMemo(
    () =>
      rowsOf(data, (id, depth, kind, group) => folds.chosen.get(id) ?? (!group && isContainer(kind) && depth < folds.depth)),
    [data, folds],
  );
  const matches = useMemo(() => findMatches(data, find.query), [data, find.query]);
  const index = Math.min(find.index, Math.max(0, matches.length - 1));
  const matchPath = matches[index];
  const matchId = matchPath ? idOf(matchPath) : null;
  const active = rows.some((row) => row.id === focused) ? focused : (rows[0]?.id ?? null);
  const signature = rows.map((row) => (row.open ? `${row.id}+` : row.id)).join('\n');

  const scroller = useRef<HTMLDivElement>(null);
  const tree = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const stroke = useRef<HTMLSpanElement>(null);
  /** The row the copy buttons are on: under the pointer, or else in focus. */
  const current = useRef<string | null>(null);
  const hasFocus = useRef(false);
  /** Where rows were before a fold made with the pointer. Keyboard folds are instant. */
  const before = useRef<{ tops: Map<string, number>; height: number } | null>(null);
  const reveal = useRef(false);

  const rowElement = (id: string | null): HTMLElement | null =>
    id === null ? null : (tree.current?.querySelector<HTMLElement>(`[data-json-row="${CSS.escape(id)}"]`) ?? null);

  // The highlight and the copy buttons are placed together, from layout positions,
  // which a row that is still travelling does not disturb.
  const point = (id: string | null, glide: boolean): void => {
    const next = rowElement(id);
    for (const old of tree.current?.querySelectorAll('[data-json-current]') ?? []) {
      if (old !== next) old.removeAttribute('data-json-current');
    }
    current.current = next ? id : null;
    next?.toggleAttribute('data-json-current', true);
    const top = next ? `0px ${next.offsetTop + (tree.current?.offsetTop ?? 0)}px` : '';
    if (highlight.current && next) highlight.current.style.height = `${next.offsetHeight}px`;
    for (const piece of [highlight.current, actions.current]) {
      if (!piece) continue;
      const was = piece.hasAttribute('data-on');
      piece.toggleAttribute('data-on', Boolean(next));
      // A second look at the same place must not turn a jump into a glide.
      if (!next || (was && piece.style.translate === top)) continue;
      // The first time, and under the keyboard, it is simply there.
      piece.style.transitionDuration = glide && was ? '' : '0s';
      piece.style.translate = top;
    }
  };

  const remember = (): void => {
    const element = scroller.current;
    if (!element) return;
    before.current = {
      height: element.offsetHeight,
      tops: new Map(
        [...(tree.current?.querySelectorAll<HTMLElement>(':scope > [data-json-row]') ?? [])].map((row) => [
          row.dataset.jsonRow ?? '',
          row.offsetTop,
        ]),
      ),
    };
  };

  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    const element = scroller.current;
    point(current.current ?? (hasFocus.current ? active : null), Boolean(old));
    if (hasFocus.current && document.activeElement === document.body) rowElement(active)?.focus();
    if (!old || !element) return;
    const height = element.offsetHeight;
    // The box grows with the rows, so they never slide past its edge.
    const sizing = travel(element, 'height', [old.height - height], { spring: 'press', rest: height });
    if (sizing) {
      element.style.overflow = 'hidden';
      const release = (): void => {
        element.style.overflow = '';
      };
      sizing.finished.then(release, release);
    }
    const from = element.scrollTop - 100;
    const to = element.scrollTop + Math.max(height, old.height) + 100;
    let added = 0;
    for (const row of tree.current?.querySelectorAll<HTMLElement>(':scope > [data-json-row]') ?? []) {
      const top = row.offsetTop;
      const was = old.tops.get(row.dataset.jsonRow ?? '');
      // Only what can be seen moves, however long the list is.
      if ((top < from || top > to) && (was === undefined || was < from || was > to)) continue;
      if (was !== undefined) glideFrom(row, { y: was - top }, { spring: 'press' });
      else if (added++ < 40) motion(row, { opacity: [0, 1], translate: ['0 -6px', '0 0'] }, { duration: 140, delay: 50, fill: 'backwards' });
    }
    // Only when the rows change, not when another one takes focus.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  // A match that was asked for comes into view and pops once.
  useLayoutEffect(() => {
    if (!reveal.current) return;
    const row = rowElement(matchId);
    const element = scroller.current;
    if (!row || !element) return;
    reveal.current = false;
    const top = row.offsetTop + (tree.current?.offsetTop ?? 0);
    if (top < element.scrollTop || top + row.offsetHeight > element.scrollTop + element.clientHeight) {
      element.scrollTop = top - (element.clientHeight - Math.min(row.offsetHeight, element.clientHeight)) / 2;
    }
    motion(row, { scale: ['0.95', '1'] }, { spring: 'loose' });
  }, [matchId, signature]);

  const openMatch = (path: JsonPath | undefined, query = find.query): void => {
    if (!path) return;
    reveal.current = true;
    setFolds((now) => {
      const chosen = new Map(now.chosen);
      for (const id of ancestorsOf(data, path)) chosen.set(id, true);
      // A match deep inside a long string is only visible with the string unfolded.
      if (matchesLate(data, path, query)) chosen.set(idOf(path), true);
      return { ...now, chosen };
    });
  };

  const viewer: Viewer = {
    labels,
    query: find.query,
    total: matches.length,
    index,
    search: (query) => {
      setFind({ query, index: 0 });
      openMatch(findMatches(data, query, 1)[0], query);
    },
    step: (by) => {
      if (!matches.length) return;
      const next = (index + by + matches.length) % matches.length;
      setFind((now) => ({ ...now, index: next }));
      openMatch(matches[next]);
      announce(fillLabel(locale, labels.position, { index: next + 1, count: matches.length }));
    },
    foldAll: (open) => {
      remember();
      setFolds({ depth: open ? Infinity : 1, chosen: new Map() });
    },
  };

  const settled = useDebouncedValue(find.query, 400);
  useEffect(() => {
    prepareAnnouncer();
  }, []);
  const said = useRef('');
  useEffect(() => {
    if (!settled.trim()) {
      said.current = '';
      return;
    }
    const total = findMatches(data, settled).length;
    const message = total ? fillLabel(locale, labels.matches, { count: total }) : labels.noMatches;
    // Data written inline is new on every render. Only a new search or count is news.
    const next = `${settled}\n${message}`;
    if (next === said.current) return;
    said.current = next;
    announce(message);
  }, [settled, data, labels, locale]);

  const toggle = (row: JsonRow, open: boolean, byPointer: boolean): void => {
    if (!row.branch || row.open === open) return;
    if (byPointer) remember();
    setFolds((now) => ({ ...now, chosen: new Map(now.chosen).set(row.id, open) }));
  };

  const take = async (id: string | null, what: 'value' | 'path'): Promise<void> => {
    const row = rows.find((other) => other.id === id);
    if (!row) return;
    setTook(what);
    const worked = await copy(what === 'value' ? copyText(row) : formatPath(name, row.path));
    const said = !worked ? labels.failed : what === 'value' ? labels.copiedValue : labels.copiedPath;
    announce(said, worked ? 'polite' : 'assertive');
    const first = rowElement(row.id);
    const sweep = stroke.current;
    if (!worked || !first || !sweep) return;
    // A stroke runs over exactly what was taken: one line, or the whole branch.
    let last = first;
    if (what === 'value') {
      let next = last.nextElementSibling;
      while (next instanceof HTMLElement && Number(next.ariaLevel) > row.level) {
        last = next;
        next = next.nextElementSibling;
      }
    }
    sweep.style.translate = `0 ${first.offsetTop + (tree.current?.offsetTop ?? 0)}px`;
    sweep.style.height = `${last.offsetTop + last.offsetHeight - first.offsetTop}px`;
    motion(sweep, { clipPath: ['inset(0 0 100% 0 round 8px)', 'inset(0 0 0% 0 round 8px)'] }, { spring: 'move' });
    motion(sweep, { opacity: [1, 1, 0] }, { duration: 700 });
  };

  const focusRow = (id: string): void => {
    flushSync(() => setFocused(id));
    rowElement(id)?.focus();
  };

  const rowFrom = (target: EventTarget): JsonRow | undefined => {
    const id = (target as Element).closest<HTMLElement>('[data-json-row]')?.dataset.jsonRow;
    return rows.find((row) => row.id === id);
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented || isComposing(event)) return;
    const at = rows.findIndex((row) => row.id === (event.target as HTMLElement).dataset.jsonRow);
    const row = rows[at];
    if (!row) return;
    const command = event.ctrlKey || event.metaKey;
    const go = (to: JsonRow | undefined): void => {
      if (to) focusRow(to.id);
    };

    if (command && event.code === 'KeyC') {
      // Text someone selected wins over the row.
      if (window.getSelection()?.toString()) return;
      void take(row.id, 'value');
    } else if (event.altKey && !command && event.code === 'KeyC') void take(row.id, 'path');
    else if (command || event.altKey) return;
    else if (event.key === 'ArrowDown') go(rows[at + 1]);
    else if (event.key === 'ArrowUp') go(rows[at - 1]);
    else if (event.key === 'Home') go(rows[0]);
    else if (event.key === 'End') go(rows.at(-1));
    else if (event.key === 'ArrowRight') {
      if (row.branch && !row.open) toggle(row, true, false);
      else if (row.open) go(rows[at + 1]);
    } else if (event.key === 'ArrowLeft') {
      if (row.open) toggle(row, false, false);
      else go(rows.findLast((other, i) => i < at && other.level < row.level));
    } else if (event.key === 'Enter' || event.key === ' ') toggle(row, !row.open, false);
    else if (event.key === '*') {
      const parent = rows.findLastIndex((other, i) => i < at && other.level < row.level);
      const chosen = new Map(folds.chosen);
      for (let i = parent + 1; i < rows.length && (rows[i]!.level >= row.level); i++) {
        if (rows[i]!.level === row.level && rows[i]!.branch) chosen.set(rows[i]!.id, true);
      }
      setFolds({ ...folds, chosen });
    } else if (event.key.length === 1) {
      const letter = event.key.toLocaleLowerCase(locale);
      go([...rows.slice(at + 1), ...rows.slice(0, at)].find((other) => String(other.name ?? '').toLocaleLowerCase(locale).startsWith(letter)));
    } else return;
    event.preventDefault();
  };

  const action = (what: 'value' | 'path') => ({
    variant: 'outline' as const,
    size: 'icon-xs' as const,
    className: 'pointer-coarse:size-9',
    'data-status': took === what ? status : 'idle',
    'aria-label': what === 'value' ? labels.copyValue : labels.copyPath,
    // Pressed by keyboard, it means the focused row, wherever the mouse is.
    onClick: (event: { detail: number }) => void take(event.detail ? current.current : focused, what),
  });

  return (
    <ViewerContext value={viewer}>
      <div
        data-slot="json-viewer"
        className={cn('sn-cut-y max-h-[28rem] w-full min-w-0 text-card-foreground', className)}
        {...props}
      >
        {children ? (
          <div data-slot="json-viewer-toolbar" className="flex flex-wrap items-center gap-1.5 rounded-xl bg-card p-1.5">
            {children}
          </div>
        ) : null}
        <div
          ref={scroller}
          data-slot="json-viewer-body"
          dir="ltr"
          className="relative min-h-0 overflow-auto overscroll-contain rounded-xl border border-transparent bg-card"
          onPointerLeave={() => point(hasFocus.current ? focused : null, true)}
          // Only a mouse that moves points: rows sliding under a resting one do not.
          onPointerMove={(event) => {
            const id = (event.target as Element).closest<HTMLElement>('[data-json-row]')?.dataset.jsonRow;
            if (id && id !== current.current && event.pointerType !== 'touch') point(id, true);
          }}
          onFocus={(event) => {
            hasFocus.current = true;
            const row = rowFrom(event.target);
            if (!row) {
              // Tabbing to the buttons means the focused row, wherever the mouse is resting.
              if (event.target.matches(':focus-visible')) point(focused, false);
              return;
            }
            setFocused(row.id);
            point(row.id, false);
          }}
          onBlur={(event) => {
            if (event.currentTarget.contains(event.relatedTarget)) return;
            hasFocus.current = false;
            point(null, false);
          }}
        >
          {rows.length ? (
            <>
              <span
                ref={highlight}
                aria-hidden="true"
                data-slot="json-viewer-highlight"
                className="pointer-events-none absolute inset-x-1.5 top-0 rounded-md bg-accent opacity-0 data-on:opacity-100 [transition:translate_var(--spring-press),opacity_120ms] motion-reduce:[transition:opacity_120ms]"
              />
              <div
                ref={tree}
                role="tree"
                data-slot="json-viewer-tree"
                aria-label={ariaLabel ?? (labelledBy ? undefined : labels.name)}
                aria-labelledby={labelledBy}
                onKeyDown={keys}
                onClick={(event) => {
                  const row = rowFrom(event.target);
                  if (!row || window.getSelection()?.toString()) return;
                  rowElement(row.id)?.focus({ preventScroll: true });
                  toggle(row, !row.open, true);
                }}
                className="relative flex flex-col p-1.5 font-mono text-[0.8125rem]"
              >
                {rows.map((row) => (
                  <Row
                    key={row.id}
                    row={row}
                    query={find.query}
                    match={row.id === matchId && !row.range}
                    tabStop={row.id === active}
                    labels={labels}
                    locale={locale}
                  />
                ))}
              </div>
              <div
                ref={actions}
                data-slot="json-viewer-actions"
                className="sn-cut-x invisible absolute end-2 top-0 h-7 items-center opacity-0 [--cut:2px] data-on:visible data-on:opacity-100 [transition:translate_var(--spring-press),opacity_100ms] motion-reduce:[transition:opacity_100ms] pointer-coarse:h-11"
              >
                <Button {...action('value')}>
                  <Swap value={status === 'failed' && took === 'value'} effect="pop">
                    {status === 'failed' && took === 'value' ? (
                      <XIcon aria-hidden="true" />
                    ) : (
                      <AnimatedIcon name="copy" active={status === 'copied' && took === 'value'} />
                    )}
                  </Swap>
                </Button>
                <Button {...action('path')}>
                  <Swap value={took === 'path' ? status : 'idle'} effect="pop">
                    {took !== 'path' || status === 'idle' ? (
                      <RouteIcon aria-hidden="true" />
                    ) : status === 'copied' ? (
                      <CheckIcon aria-hidden="true" />
                    ) : (
                      <XIcon aria-hidden="true" />
                    )}
                  </Swap>
                </Button>
              </div>
              <span
                ref={stroke}
                aria-hidden="true"
                data-slot="json-viewer-stroke"
                className="pointer-events-none absolute inset-x-1.5 top-0 rounded-lg border border-transparent bg-primary/15 opacity-0"
              />
            </>
          ) : (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">{labels.empty}</p>
          )}
        </div>
      </div>
    </ViewerContext>
  );
}

/** Whether the match in a long string is past what its closed line shows. */
function matchesLate(data: unknown, path: JsonPath, query: string): boolean {
  let value = data;
  for (const part of path) value = entriesOf(value).find(([key]) => key === part)?.[1];
  if (typeof value !== 'string' || value.length <= LONG) return false;
  return (highlightRanges(value, query)[0]?.[0] ?? 0) > 24;
}

export interface JsonViewerSearchProps extends Omit<SearchFieldProps, 'value' | 'defaultValue' | 'labels'> {}

/** Finds keys and values, opens the way to each and steps between them with Enter. */
function JsonViewerSearch({ className, onKeyDown, onValueChange, ...props }: JsonViewerSearchProps) {
  const { labels, query, total, index, search, step } = useViewer('JsonViewerSearch');
  const locale = useLocale();
  const searching = query.trim() !== '';
  // With the count and arrows beside it the field needs a line of its own sooner.

  return (
    <div
      data-slot="json-viewer-search"
      className={cn('flex min-w-0 flex-wrap items-center justify-end gap-1', searching ? 'flex-[1_1_16rem]' : 'flex-[1_1_10rem]')}
    >
      <SearchField
        size="sm"
        aria-label={labels.search}
        placeholder={labels.search}
        value={query}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (!details.isCanceled) search(next);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== 'Enter' || isComposing(event)) return;
          event.preventDefault();
          step(event.shiftKey ? -1 : 1);
        }}
        className={cn('flex-[1_1_9rem]', className)}
        {...props}
      />
      {searching ? (
        <div className="flex shrink-0 items-center gap-1">
          <span data-slot="json-viewer-count" className="px-1.5 text-xs text-muted-foreground tabular-nums">
            {total ? fillLabel(locale, labels.position, { index: index + 1, count: total }) : labels.noMatches}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label={labels.previous} disabled={!total} focusableWhenDisabled onClick={() => step(-1)}>
            <ChevronUpIcon aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={labels.next} disabled={!total} focusableWhenDisabled onClick={() => step(1)}>
            <ChevronDownIcon aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export interface JsonViewerFoldProps extends ComponentProps<'div'> {}

/** Two buttons that open or close every branch. */
function JsonViewerFold({ className, ...props }: JsonViewerFoldProps) {
  const { labels, foldAll } = useViewer('JsonViewerFold');
  return (
    <div data-slot="json-viewer-fold" className={cn('sn-cut-x ms-auto', className)} {...props}>
      <Button variant="secondary" size="icon-sm" aria-label={labels.expandAll} onClick={() => foldAll(true)}>
        <ChevronsUpDownIcon aria-hidden="true" />
      </Button>
      <Button variant="secondary" size="icon-sm" aria-label={labels.collapseAll} onClick={() => foldAll(false)}>
        <ChevronsDownUpIcon aria-hidden="true" />
      </Button>
    </div>
  );
}

export { JsonViewer, JsonViewerFold, JsonViewerSearch };
export type { JsonPath } from './data.ts';
