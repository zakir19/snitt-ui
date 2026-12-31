'use client';

import { CheckIcon, UndoIcon, UnfoldVerticalIcon, XIcon } from 'lucide-react';
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useElementSize } from '../../hooks/use-element-size.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control.tsx';
import { diffTexts, diffWords, parsePatch, type DiffDecision, type DiffFile, type DiffLine, type DiffSegment } from './diff.ts';

export { applyDecisions, diffTexts, diffWords, parsePatch } from './diff.ts';
export type { DiffBlock, DiffDecision, DiffFile, DiffLine, DiffOp, DiffSegment } from './diff.ts';

export type DiffViewMode = 'unified' | 'split';

const defaultLabels = defineLabels({
  view: 'Layout',
  unified: 'Unified',
  split: 'Split',
  accept: 'Accept',
  reject: 'Reject',
  undo: 'Undo',
  accepted: 'Accepted',
  rejected: 'Rejected',
  acceptAll: 'Accept all',
  rejectAll: 'Reject all',
  changes: 'Changes',
  change: 'Change {number} of {total}',
  decided: 'Change {number}: {decision}',
  allDecided: { one: '{count} change: {decision}', other: '{count} changes: {decision}' },
  reviewed: { other: '{done} of {count} reviewed' },
  added: 'Added',
  removed: 'Removed',
  counts: { one: '{count} line added, {removed} removed', other: '{count} lines added, {removed} removed' },
  show: { one: 'Show {count} unchanged line', other: 'Show {count} unchanged lines' },
  skipped: { one: '{count} line not in this patch', other: '{count} lines not in this patch' },
  same: 'No changes',
});

export type DiffViewLabels = typeof defaultLabels;

/** Narrower than this, two columns of code cannot be read. */
const SPLIT_FROM = 560;
/** Long stretches are cut into pieces the browser can skip while they are off screen. */
const CHUNK = 100;
/** A stretch this short is shown rather than folded away. */
const WORTH_FOLDING = 4;

type Marks = Map<DiffLine, DiffSegment[]>;

/** Removed and added lines next to each other, or a stretch both texts have. */
type Run = { type: 'same'; lines: DiffLine[] } | { type: 'change'; removed: DiffLine[]; added: DiffLine[] };

function runsOf(lines: DiffLine[]): Run[] {
  const runs: Run[] = [];
  for (const line of lines) {
    let last = runs.at(-1);
    if (line.type === 'same') {
      if (last?.type === 'same') last.lines.push(line);
      else runs.push({ type: 'same', lines: [line] });
      continue;
    }
    if (last?.type !== 'change') {
      last = { type: 'change', removed: [], added: [] };
      runs.push(last);
    }
    (line.type === 'del' ? last.removed : last.added).push(line);
  }
  return runs;
}

/** The words that differ between each removed line and the added line that replaced it. */
function marksOf(runs: Run[]): Marks {
  const marks: Marks = new Map();
  for (const run of runs) {
    if (run.type !== 'change') continue;
    const pairs = Math.min(run.removed.length, run.added.length, 300);
    for (let index = 0; index < pairs; index += 1) {
      const before = run.removed[index]!;
      const after = run.added[index]!;
      const words = diffWords(before.text, after.text);
      if (words) {
        marks.set(before, words[0]);
        marks.set(after, words[1]);
      }
    }
  }
  return marks;
}

interface RowOptions {
  wrap: boolean;
  marks: Marks;
  labels: DiffViewLabels;
}

/** The text of a line, with the words that changed marked. */
function LineText({ line, marks }: { line: DiffLine; marks: Marks }) {
  const segments = marks.get(line);
  if (!segments) return line.text;
  return segments.map((segment, index) =>
    segment.changed ? (
      <span
        key={index}
        data-changed=""
        className={cn(
          'rounded-[3px] forced-colors:underline',
          line.type === 'del'
            ? 'bg-[color-mix(in_oklab,var(--color-destructive-edge)_34%,transparent)]'
            : 'bg-[color-mix(in_oklab,var(--color-success-edge)_34%,transparent)]',
          'transition-[background-color] duration-400 in-data-settled:bg-transparent',
        )}
      >
        {segment.text}
      </span>
    ) : (
      segment.text
    ),
  );
}

const tint = {
  add: 'bg-success-soft in-data-settled:bg-transparent',
  del: 'bg-destructive-soft in-data-settled:bg-transparent',
  same: '',
} as const;

const ink = {
  add: 'text-success-ink in-data-settled:text-muted-foreground',
  del: 'text-destructive-ink in-data-settled:text-muted-foreground',
  same: 'text-muted-foreground',
} as const;

const SIGN = { add: '+', del: '−', same: '' } as const;

const fade = 'transition-[background-color,color,opacity] duration-400 motion-reduce:duration-120';

function Code({ line, options }: { line: DiffLine; options: RowOptions }) {
  return (
    <span
      data-slot="diff-view-code"
      className={cn('min-w-0 flex-1 pe-3 ps-1', options.wrap ? 'whitespace-pre-wrap wrap-anywhere' : 'whitespace-pre')}
    >
      {line.type !== 'same' ? (
        <span className="sr-only">{line.type === 'add' ? options.labels.added : options.labels.removed}: </span>
      ) : null}
      <LineText line={line} marks={options.marks} />
    </span>
  );
}

const number = 'w-[calc(var(--digits)*1ch+0.75rem)] shrink-0 pe-1 text-end select-none';

function UnifiedRow({ line, options }: { line: DiffLine; options: RowOptions }) {
  return (
    <div dir="ltr" data-slot="diff-view-line" data-type={line.type} className={cn('flex min-h-5 text-start', tint[line.type], fade)}>
      {/* The numbers stay while the code scrolls sideways. The tint is painted twice so they stay opaque. */}
      <span className="sticky inset-s-0 flex shrink-0 self-stretch bg-card">
        <span className={cn('flex self-stretch', tint[line.type], ink[line.type], fade)}>
          <span className={cn(number, '@max-md:hidden')}>{line.oldNumber}</span>
          <span className={cn(number, line.type === 'del' && '@max-md:hidden')}>{line.newNumber}</span>
          {/* A narrow screen has room for one number: the new one, or the old one for a removed line. */}
          {line.type === 'del' ? <span className={cn(number, 'hidden @max-md:inline-block')}>{line.oldNumber}</span> : null}
          <span aria-hidden="true" className="w-5 shrink-0 text-center select-none">
            {SIGN[line.type]}
          </span>
        </span>
      </span>
      <Code line={line} options={options} />
    </div>
  );
}

function Side({ line, side, options }: { line?: DiffLine; side: 'old' | 'new'; options: RowOptions }) {
  if (!line) return <span data-side={side} aria-hidden="true" className="bg-muted/60 in-data-settled:bg-transparent" />;
  const at = side === 'old' ? line.oldNumber : line.newNumber;
  return (
    <span data-side={side} data-type={line.type} className={cn('flex min-w-0', tint[line.type], ink[line.type], fade)}>
      <span className={number}>{at}</span>
      <span aria-hidden="true" className="w-4 shrink-0 text-center select-none">
        {SIGN[line.type]}
      </span>
      <span className="flex min-w-0 flex-1 text-foreground">
        <Code line={line} options={options} />
      </span>
    </span>
  );
}

function SplitRow({ before, after, options }: { before?: DiffLine; after?: DiffLine; options: RowOptions }) {
  return (
    <div dir="ltr" data-slot="diff-view-line" className="grid min-h-5 grid-cols-2 gap-x-(--cut,2px) text-start">
      <Side line={before} side="old" options={options} />
      <Side line={after} side="new" options={options} />
    </div>
  );
}

/** Rows in pieces, so that a file of thousands of lines only lays out what is near the screen. */
function chunked<T>(rows: T[], render: (row: T, index: number) => ReactNode): ReactNode {
  if (rows.length <= CHUNK) return rows.map(render);
  return Array.from({ length: Math.ceil(rows.length / CHUNK) }, (_, chunk) => (
    <div key={chunk} className="[contain-intrinsic-size:auto_2000px] [content-visibility:auto]">
      {rows.slice(chunk * CHUNK, (chunk + 1) * CHUNK).map((row, index) => render(row, chunk * CHUNK + index))}
    </div>
  ));
}

const SameRows = memo(function SameRows({ lines, split, options }: { lines: DiffLine[]; split: boolean; options: RowOptions }) {
  return chunked(lines, (line, index) =>
    split ? (
      <SplitRow key={index} before={line} after={line} options={options} />
    ) : (
      <UnifiedRow key={index} line={line} options={options} />
    ),
  );
});

/** Lines that fold away once the change they belong to goes the other way. */
function Fold({ gone, children }: { gone: boolean; children: ReactNode }) {
  return (
    <div
      data-slot="diff-view-fold"
      data-gone={gone || undefined}
      aria-hidden={gone || undefined}
      inert={gone}
      className="grid grid-rows-[1fr] [transition:grid-template-rows_var(--spring-move),opacity_160ms_ease] data-gone:grid-rows-[0fr] data-gone:opacity-0 motion-reduce:[transition:opacity_120ms]"
    >
      <div className="min-h-0 overflow-clip">{children}</div>
    </div>
  );
}

function ChangeRows({
  runs,
  split,
  decision,
  options,
}: {
  runs: Run[];
  split: boolean;
  decision: DiffDecision | undefined;
  options: RowOptions;
}) {
  // What goes: the old lines when a change is taken, the new ones when it is not.
  const losing = decision === 'accepted' ? 'del' : decision === 'rejected' ? 'add' : undefined;
  return runs.map((run, index) => {
    if (run.type === 'same') return <SameRows key={index} lines={run.lines} split={split} options={options} />;
    if (!split) {
      return (
        <div key={index}>
          {(['del', 'add'] as const).map((type) => (
            <Fold key={type} gone={losing === type}>
              {chunked(type === 'del' ? run.removed : run.added, (line, row) => (
                <UnifiedRow key={row} line={line} options={options} />
              ))}
            </Fold>
          ))}
        </div>
      );
    }
    const pairs = Array.from({ length: Math.max(run.removed.length, run.added.length) }, (_, row) => [
      run.removed[row],
      run.added[row],
    ]);
    return (
      <div key={index}>
        {chunked(pairs, ([before, after], row) => (
          // A row with something on one side only closes up. A pair keeps its place and loses one half.
          <Fold key={row} gone={(losing === 'del' && !after) || (losing === 'add' && !before)}>
            <div
              className={cn(
                losing === 'del' && '[&_[data-side=old]]:opacity-0',
                losing === 'add' && '[&_[data-side=new]]:opacity-0',
              )}
            >
              <SplitRow before={before} after={after} options={options} />
            </div>
          </Fold>
        ))}
      </div>
    );
  });
}

interface HunkProps {
  lines: DiffLine[];
  number: number;
  total: number;
  split: boolean;
  wrap: boolean;
  reviewable: boolean;
  decision: DiffDecision | undefined;
  direction: 'ltr' | 'rtl' | undefined;
  labels: DiffViewLabels;
  onDecide: (decision: DiffDecision | undefined, event: MouseEvent) => void;
}

/** One change. While it is open it stands loose from the file, and once decided it closes back into it. */
function Hunk({ lines, number, total, split, wrap, reviewable, decision, direction, labels, onDecide }: HunkProps) {
  const runs = useMemo(() => runsOf(lines), [lines]);
  const options = useMemo(() => ({ wrap, labels, marks: marksOf(runs) }), [runs, wrap, labels]);
  const locale = useLocale();
  const root = useRef<HTMLDivElement>(null);
  // Where the keyboard goes once the button it pressed is gone.
  const refocus = useRef(false);
  const last = useRef(decision);

  useLayoutEffect(() => {
    if (last.current === decision) return;
    last.current = decision;
    if (!refocus.current) return;
    refocus.current = false;
    root.current?.querySelector<HTMLElement>(decision ? '[data-action=undo]' : '[data-action=accept]')?.focus();
  }, [decision]);

  const decide = (next: DiffDecision | undefined) => (event: MouseEvent) => {
    refocus.current = true;
    onDecide(next, event);
  };

  const open = reviewable && !decision;
  const name = fillLabel(locale, labels.change, { number, total });

  return (
    <div
      ref={root}
      role="group"
      aria-label={name}
      data-slot="diff-view-hunk"
      data-decision={decision}
      data-settled={decision ? '' : undefined}
      data-open={open || undefined}
      className={cn(
        '[transition:margin_var(--spring-move),border-radius_var(--spring-move),background-color_200ms] motion-reduce:transition-none',
        open && 'mx-1.5 my-1.5 overflow-clip rounded-lg bg-muted forced-colors:border forced-colors:border-[CanvasText]',
      )}
    >
      {reviewable ? (
        <div className={cn(!wrap && 'sticky inset-s-0 w-[calc(100cqw-0.75rem)]')}>
        <div
          data-slot="diff-view-hunk-bar"
          dir={direction}
          className="flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1 py-1 ps-3 pe-1 font-sans text-xs"
        >
          <span className="min-w-0 flex-1 truncate font-medium text-muted-foreground">{name}</span>
          {decision ? (
            <>
              <span className="flex items-center gap-1 font-medium text-foreground transition-[opacity,scale] duration-200 starting:scale-90 starting:opacity-0">
                {decision === 'accepted' ? (
                  <CheckIcon aria-hidden="true" className="size-3.5 text-success-ink" />
                ) : (
                  <XIcon aria-hidden="true" className="size-3.5 text-destructive-ink" />
                )}
                {decision === 'accepted' ? labels.accepted : labels.rejected}
              </span>
              <Button variant="ghost" size="sm" data-action="undo" onClick={decide(undefined)}>
                <UndoIcon aria-hidden="true" className="rtl:-scale-x-100" />
                {labels.undo}
              </Button>
            </>
          ) : (
            <span className="sn-cut-x">
              <Button variant="secondary" size="sm" className="bg-card" data-action="reject" onClick={decide('rejected')}>
                <XIcon aria-hidden="true" />
                {labels.reject}
              </Button>
              <Button variant="secondary" size="sm" className="bg-card" data-action="accept" onClick={decide('accepted')}>
                <CheckIcon aria-hidden="true" />
                {labels.accept}
              </Button>
            </span>
          )}
        </div>
        </div>
      ) : null}
      <div className={cn(open && 'bg-card')}>
        <ChangeRows runs={runs} split={split} decision={decision} options={options} />
      </div>
    </div>
  );
}

/** A stretch of unchanged lines, folded to a button until someone wants to read it. */
function Unchanged({
  lines,
  before,
  after,
  context,
  split,
  options,
}: {
  lines: DiffLine[];
  /** There is a change above, or below, that wants lines of context. */
  before: boolean;
  after: boolean;
  context: number;
  split: boolean;
  options: RowOptions;
}) {
  const [open, setOpen] = useState(false);
  const locale = useLocale();
  const revealed = useRef<HTMLDivElement>(null);
  const pointer = useRef(false);
  const head = before ? context : 0;
  const tail = after ? context : 0;
  const hidden = lines.length - head - tail;

  useLayoutEffect(() => {
    const element = revealed.current;
    if (!open || !element) return;
    element.focus({ preventScroll: true });
    if (!pointer.current) return;
    motion(element, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'] }, { spring: 'settle' });
    if (element.offsetHeight < 600) motion(element, { height: ['2.25rem', `${element.offsetHeight}px`] }, { spring: 'settle' });
  }, [open]);

  if (hidden < WORTH_FOLDING) return <SameRows lines={lines} split={split} options={options} />;

  return (
    <>
      {head ? <SameRows lines={lines.slice(0, head)} split={split} options={options} /> : null}
      {open ? (
        <div ref={revealed} tabIndex={-1} data-slot="diff-view-revealed" className="sn-focus-inset overflow-clip">
          <SameRows lines={lines.slice(head, head + hidden)} split={split} options={options} />
        </div>
      ) : (
        <button
          type="button"
          data-slot="diff-view-expand"
          onClick={(event) => {
            pointer.current = event.detail > 0;
            setOpen(true);
          }}
          className={cn(
            !options.wrap && 'sticky! inset-s-0 max-w-[100cqw]',
            'sn-focus-inset sn-target relative flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 border-0 bg-muted px-3 font-sans text-xs text-muted-foreground transition-[background-color,color] duration-120 hover:bg-accent hover:text-accent-foreground',
          )}
        >
          <UnfoldVerticalIcon aria-hidden="true" className="size-3.5" />
          {fillLabel(locale, options.labels.show, { count: hidden })}
        </button>
      )}
      {tail ? <SameRows lines={lines.slice(head + hidden)} split={split} options={options} /> : null}
    </>
  );
}

export interface DiffViewProps extends Omit<ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  /** The text before the change. */
  original?: string;
  /** The text after it. */
  modified?: string;
  /** A unified diff, instead of the two texts. It may still be arriving. */
  patch?: string;
  /** Shown above the code. A patch brings its own file names. */
  filename?: string;
  /** One column, or old and new side by side. Narrow boxes always show one column. */
  view?: DiffViewMode;
  /**
   * The layout it starts with.
   * @default 'unified'
   */
  defaultView?: DiffViewMode;
  /** Called when someone switches layout. */
  onViewChange?: (view: DiffViewMode) => void;
  /**
   * Gives each change its own accept and reject buttons.
   * @default false
   */
  reviewable?: boolean;
  /** What has been decided, by change: `h1` is the first one. */
  decisions?: Readonly<Record<string, DiffDecision>>;
  /** What was decided before, for a review that is picked up again. */
  defaultDecisions?: Readonly<Record<string, DiffDecision>>;
  /** Called with every decision. `applyDecisions` turns them into the resulting text. */
  onDecisionsChange?: (decisions: Readonly<Record<string, DiffDecision>>) => void;
  /**
   * How many unchanged lines stay visible around each change.
   * @default 3
   */
  context?: number;
  /**
   * Breaks long lines. Without it the unified layout scrolls sideways.
   * @default true
   */
  wrap?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<DiffViewLabels>;
}

const NO_DECISIONS: Readonly<Record<string, DiffDecision>> = {};

/** What changed between two texts, one change at a time. */
function DiffView({
  original = '',
  modified = '',
  patch,
  filename,
  view: viewProp,
  defaultView = 'unified',
  onViewChange,
  reviewable = false,
  decisions: decisionsProp,
  defaultDecisions = NO_DECISIONS,
  onDecisionsChange,
  context = 3,
  wrap = true,
  labels: own,
  className,
  style,
  ...props
}: DiffViewProps) {
  const labels = useLabels('diff-view', defaultLabels, own);
  const locale = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(root);
  const [view, setView] = useControllableState<DiffViewMode>({ value: viewProp, defaultValue: defaultView, onChange: onViewChange });
  const [decisions, setDecisions] = useControllableState({
    value: decisionsProp,
    defaultValue: defaultDecisions,
    onChange: onDecisionsChange,
  });
  const [instant, setInstant] = useState(false);
  const [direction, setDirection] = useState<'ltr' | 'rtl'>();
  const files = useMemo<DiffFile[]>(
    () => (patch === undefined ? [{ ...diffTexts(original, modified), name: filename }] : parsePatch(patch)),
    [patch, original, modified, filename],
  );
  const ids = useMemo(
    () => files.flatMap((file) => file.blocks.flatMap((block) => (block.kind === 'hunk' ? [block.id] : []))),
    [files],
  );
  const narrow = width > 0 && width < SPLIT_FROM;
  const split = view === 'split' && !narrow;
  const wraps = wrap || split;
  const done = ids.filter((id) => decisions[id]).length;
  const added = files.reduce((sum, file) => sum + file.added, 0);
  const removed = files.reduce((sum, file) => sum + file.removed, 0);
  const digits = useMemo(() => {
    const last = files.flatMap((file) => file.blocks).findLast((block) => block.kind !== 'skip');
    const line = last?.lines.at(-1);
    return String(Math.max(line?.oldNumber ?? 0, line?.newNumber ?? 0, 10)).length;
  }, [files]);

  useEffect(() => {
    if (reviewable) prepareAnnouncer();
  }, [reviewable]);

  // Code always runs left to right. The buttons between it keep the page's direction.
  useLayoutEffect(() => {
    if (root.current) setDirection(getComputedStyle(root.current).direction === 'rtl' ? 'rtl' : 'ltr');
  }, []);

  const word = (decision: DiffDecision | undefined): string =>
    decision === 'accepted' ? labels.accepted : decision === 'rejected' ? labels.rejected : labels.undo;

  const decide = (id: string, decision: DiffDecision | undefined, event: MouseEvent): void => {
    // What the keyboard does is done at once.
    setInstant(event.detail === 0);
    const next = { ...decisions };
    if (decision) next[id] = decision;
    else delete next[id];
    setDecisions(next);
    announce(fillLabel(locale, labels.decided, { number: ids.indexOf(id) + 1, decision: word(decision) }));
  };

  const decideAll = (decision: DiffDecision, event: MouseEvent): void => {
    setInstant(event.detail === 0);
    const open = ids.filter((id) => !decisions[id]);
    setDecisions({ ...decisions, ...Object.fromEntries(open.map((id) => [id, decision])) });
    announce(fillLabel(locale, labels.allDecided, { count: open.length, decision: word(decision) }));
    // These buttons are about to go. The box stays, so focus does not fall back to the page.
    root.current?.focus({ preventScroll: true });
  };

  const count = (value: number): string => numberFormat(locale).format(value);
  const plain = useMemo<RowOptions>(() => ({ wrap: wraps, labels, marks: new Map() }), [wraps, labels]);

  return (
    <div
      ref={root}
      tabIndex={-1}
      data-slot="diff-view"
      data-view={split ? 'split' : 'unified'}
      data-instant={instant || undefined}
      className={cn(
        'sn-focus @container relative grid w-full min-w-0 gap-(--cut,2px) overflow-clip rounded-xl text-sm text-card-foreground data-instant:**:transition-none!',
        className,
      )}
      style={{ '--digits': digits, ...style } as CSSProperties}
      {...props}
    >
      <div data-slot="diff-view-header" className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 bg-card py-1.5 ps-4 pe-1.5">
        <span className="flex min-w-0 flex-[1_1_10rem] items-center gap-3">
          {patch === undefined && filename ? (
            <span data-slot="diff-view-filename" dir="ltr" className="min-w-0 truncate font-mono text-xs font-medium">
              {filename}
            </span>
          ) : null}
          <span data-slot="diff-view-counts" dir="ltr" className="flex shrink-0 gap-2 font-mono text-xs font-medium">
            <span className="sr-only">{fillLabel(locale, labels.counts, { count: added, removed })}</span>
            <span aria-hidden="true" className="text-success-ink">
              +{count(added)}
            </span>
            <span aria-hidden="true" className="text-destructive-ink">
              −{count(removed)}
            </span>
          </span>
        </span>
        {reviewable && ids.length ? (
          <span data-slot="diff-view-progress" className="flex text-xs text-muted-foreground tabular-nums">
            <Swap value={done}>{fillLabel(locale, labels.reviewed, { done, count: ids.length })}</Swap>
          </span>
        ) : null}
        {reviewable && ids.length > 1 && done < ids.length ? (
          <span className="sn-cut-x">
            <Button variant="secondary" size="sm" onClick={(event) => decideAll('rejected', event)}>
              {labels.rejectAll}
            </Button>
            <Button variant="secondary" size="sm" onClick={(event) => decideAll('accepted', event)}>
              {labels.acceptAll}
            </Button>
          </span>
        ) : null}
        {narrow ? null : (
          <SegmentedControl
            size="sm"
            aria-label={labels.view}
            value={view}
            onValueChange={(next) => setView(next as DiffViewMode)}
          >
            <SegmentedControlItem value="unified">{labels.unified}</SegmentedControlItem>
            <SegmentedControlItem value="split">{labels.split}</SegmentedControlItem>
          </SegmentedControl>
        )}
      </div>

      {files.map((file, fileIndex) => {
        const blocks = file.blocks;
        return (
          <div key={fileIndex} data-slot="diff-view-file" className="min-w-0 bg-card">
            {patch !== undefined && file.name ? (
              <div dir="ltr" className="truncate px-4 pt-2 pb-1 text-start font-mono text-xs font-medium">
                {file.oldName && file.oldName !== file.name ? `${file.oldName} → ${file.name}` : file.name}
              </div>
            ) : null}
            <div
              role="region"
              aria-label={file.name ? `${labels.changes}: ${file.name}` : labels.changes}
              tabIndex={0}
              dir={wraps ? undefined : 'ltr'}
              className="sn-focus-inset min-w-0 overflow-x-auto font-mono text-xs leading-5 [tab-size:2]"
            >
              <div className={cn(!wraps && 'w-max min-w-full')}>
                {blocks.map((block, index) => {
                  if (block.kind === 'skip') {
                    return (
                      <p key={index} dir={direction} className="m-0 bg-muted px-3 py-1.5 text-center font-sans text-muted-foreground">
                        {fillLabel(locale, labels.skipped, { count: block.count })}
                      </p>
                    );
                  }
                  if (block.kind === 'same') {
                    return (
                      <Unchanged
                        // A new text folds its stretches again.
                        key={`${index}-${block.lines[0]?.newNumber}`}
                        lines={block.lines}
                        before={blocks[index - 1]?.kind === 'hunk'}
                        after={blocks[index + 1]?.kind === 'hunk'}
                        context={context}
                        split={split}
                        options={plain}
                      />
                    );
                  }
                  return (
                    <Hunk
                      key={block.id}
                      lines={block.lines}
                      number={ids.indexOf(block.id) + 1}
                      total={ids.length}
                      split={split}
                      wrap={wraps}
                      reviewable={reviewable}
                      decision={decisions[block.id]}
                      direction={direction}
                      labels={labels}
                      onDecide={(decision, event) => decide(block.id, decision, event)}
                    />
                  );
                })}
                {ids.length ? null : (
                  <p dir={direction} className="m-0 px-4 py-6 text-center font-sans text-sm text-muted-foreground">
                    {labels.same}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { DiffView };
