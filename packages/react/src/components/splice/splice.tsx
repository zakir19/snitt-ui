'use client';

import { CheckIcon, XIcon } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { glideFrom, motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control.tsx';
import { Sortable, SortableHandle, SortableItem } from '../sortable/sortable.tsx';
import { spliceText, togglePiece, type SpliceAnswer } from './pieces.ts';

const defaultLabels = defineLabels({
  result: 'Your answer',
  empty: 'Take the pieces you want. They join here.',
  answers: 'Answers',
  all: 'Take all',
  allOf: 'Take all of {name}',
  remove: 'Give back piece {position}',
  piece: 'Piece {position} from {name}',
  taken: { one: 'Taken from {name}. Your answer has {count} piece', other: 'Taken from {name}. Your answer has {count} pieces' },
  given: { one: 'Given back. Your answer has {count} piece', other: 'Given back. Your answer has {count} pieces' },
});

export type SpliceLabels = typeof defaultLabels;

export interface SpliceProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The answers, each cut into the pieces people can take. Two or three. */
  answers: readonly SpliceAnswer[];
  /** The ids of the taken pieces, in order, when you keep them. */
  value?: readonly string[];
  /** The taken pieces at first. */
  defaultValue?: readonly string[];
  /** Called when a piece is taken, given back or moved. `spliceText` makes the text. */
  onValueChange?: (value: readonly string[]) => void;
  /** Goes under the finished answer: a button that uses or copies it. */
  children?: ReactNode;
  /** Replaces the built-in texts. */
  labels?: Partial<SpliceLabels>;
}

/** Wide enough for the answers and the result side by side. Below it, one answer is shown at a time. */
const WIDE = {
  two: { grid: '@2xl/splice:grid-cols-3', tabs: '@2xl/splice:hidden', column: '@max-2xl/splice:data-away:hidden' },
  more: { grid: '@4xl/splice:grid-cols-4', tabs: '@4xl/splice:hidden', column: '@max-4xl/splice:data-away:hidden' },
};

const NONE: readonly string[] = [];

/** Several answers cut into pieces. Take the best of each, and they join into one. */
function Splice({ answers, value: controlled, defaultValue = NONE, onValueChange, children, labels: own, className, ref, ...props }: SpliceProps) {
  const labels = useLabels('splice', defaultLabels, own);
  const locale = useLocale();
  const id = useId();
  const [value, setValue] = useControllableState<readonly string[]>({ value: controlled, defaultValue, onChange: onValueChange });
  const [shown, setShown] = useState(answers[0]?.id ?? '');
  const root = useRef<HTMLDivElement>(null);
  const both = useMemo(() => mergeRefs(root, ref), [ref]);
  const places = useRef<{ value: readonly string[]; spots: Map<string, DOMRect> } | null>(null);
  const focusNext = useRef<string | null>(null);

  const pieces = answers.flatMap((answer) => answer.pieces.map((piece, index) => ({ ...piece, answer, index })));
  const byId = new Map(pieces.map((piece) => [piece.id, piece]));
  const taken = value.filter((item) => byId.has(item));
  const layout = answers.length > 2 ? WIDE.more : WIDE.two;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  /** Where every piece is now. Called right before a change, so scrolling in between does not matter. */
  const remember = (): void => {
    const spots = new Map<string, DOMRect>();
    for (const element of root.current?.querySelectorAll<HTMLElement>('[data-splice]') ?? []) {
      if (element.offsetWidth) spots.set(element.dataset.splice ?? '', element.getBoundingClientRect());
    }
    places.current = { value: taken, spots };
  };

  useLayoutEffect(() => {
    const before = places.current;
    places.current = null;
    if (!before || !root.current) return;
    let sent = 0;
    for (const element of root.current.querySelectorAll<HTMLElement>('[data-splice]')) {
      const [side, piece = ''] = (element.dataset.splice ?? '').split(/ (.*)/);
      const was = before.value.includes(piece);
      const is = taken.includes(piece);
      // It comes from the other side when it was just taken or given back. A piece that stayed only makes room.
      const from = before.spots.get(was === is ? `${side} ${piece}` : side === 'in' ? `out ${piece}` : `in ${piece}`);
      const crosses = was !== is && (side === 'out') === is;
      if (!from || !element.offsetWidth || (was !== is && !crosses)) continue;
      const now = element.getBoundingClientRect();
      const x = from.left - now.left;
      const y = from.top - now.top;
      if (!x && !y) continue;
      if (!crosses) {
        glideFrom(element, { x, y });
        continue;
      }
      // Over the pieces it passes. One that joins your answer goes over one that leaves it.
      motion(element, { zIndex: ['1', '1'] }, { duration: 420 });
      const delay = Math.min(5, sent++) * 25;
      motion(element, { translate: [`${x}px ${y}px`, '0 0'] }, { spring: 'settle', delay, fill: 'backwards' });
    }
    if (focusNext.current) root.current.querySelector<HTMLElement>(focusNext.current)?.focus({ preventScroll: true });
    focusNext.current = null;
  }, [taken.join(' ')]); // oxlint-disable-line react-hooks/exhaustive-deps - runs when the pieces changed, not on every render

  const change = (next: readonly string[]): void => {
    remember();
    setValue(next);
  };

  const toggle = (piece: string): void => {
    const next = togglePiece(answers, taken, piece);
    change(next);
    const text = next.includes(piece) ? labels.taken : labels.given;
    announce(fillLabel(locale, text, { name: byId.get(piece)?.answer.name ?? '', count: next.length }));
  };

  const giveBack = (piece: string, index: number): void => {
    // Focus goes to the piece that takes its place, or to where it went.
    const next = taken[index + 1] ?? taken[index - 1];
    focusNext.current = next ? `[data-splice="out ${CSS.escape(next)}"] [data-slot="splice-remove"]` : `[data-splice="in ${CSS.escape(piece)}"]`;
    toggle(piece);
  };

  return (
    <div ref={both} data-slot="splice" className={cn('@container/splice w-full min-w-0 text-sm', className)} {...props}>
      <div className={cn('grid min-w-0 items-start gap-x-4 gap-y-5', layout.grid)}>
        <SegmentedControl
          size="sm"
          aria-label={String(labels.answers)}
          value={shown}
          onValueChange={(next) => setShown(String(next))}
          className={cn('w-full', layout.tabs)}
        >
          {answers.map((answer) => (
            <SegmentedControlItem key={answer.id} value={answer.id}>
              {answer.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        {answers.map((answer) => (
          <section key={answer.id} aria-labelledby={`${id}${answer.id}`} data-slot="splice-answer" data-away={answer.id === shown ? undefined : ''} className={cn('min-w-0', layout.column)}>
            <div className="flex h-9 items-center gap-2 ps-1">
              <h3 id={`${id}${answer.id}`} className="min-w-0 flex-1 truncate font-medium">
                {answer.name}
              </h3>
              <Button variant="ghost" size="xs" aria-label={fillLabel(locale, labels.allOf, { name: answer.name })} onClick={() => change(answer.pieces.map((piece) => piece.id))}>
                {String(labels.all)}
              </Button>
            </div>
            <div className="sn-cut-y">
              {answer.pieces.map((piece) => {
                const isTaken = taken.includes(piece.id);
                return (
                  <button
                    key={piece.id}
                    type="button"
                    aria-pressed={isTaken}
                    data-slot="splice-piece"
                    data-splice={`in ${piece.id}`}
                    data-taken={isTaken || undefined}
                    onClick={() => toggle(piece.id)}
                    className={cn(
                      'sn-focus relative flex w-full cursor-pointer items-start gap-2 rounded-lg border border-transparent bg-block p-3 text-start text-secondary-foreground hover:bg-block-hover',
                      '[transition:background-color_120ms_ease,border-color_120ms_ease,color_120ms_ease,scale_var(--spring-pop)] active:scale-[0.985] motion-reduce:active:scale-100',
                      // What was taken leaves a hole in its shape.
                      'data-taken:border-input data-taken:bg-transparent data-taken:text-muted-foreground',
                    )}
                  >
                    <span className="min-w-0 flex-1 wrap-anywhere whitespace-pre-line">{piece.text}</span>
                    {isTaken ? <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        <section aria-labelledby={`${id}result`} data-slot="splice-result" className="min-w-0">
          <div className="flex h-9 items-center gap-2 ps-1">
            <h3 id={`${id}result`} className="min-w-0 truncate font-medium">
              {String(labels.result)}
            </h3>
            <NumberTicker value={taken.length} className="text-muted-foreground" />
          </div>
          {taken.length ? (
            <Sortable aria-labelledby={`${id}result`} onReorder={(next) => setValue(next)} className="z-2">
              {taken.map((item, index) => {
                const piece = byId.get(item)!;
                return (
                  <SortableItem
                    key={item}
                    value={item}
                    label={fillLabel(locale, labels.piece, { position: piece.index + 1, name: piece.answer.name })}
                    data-splice={`out ${item}`}
                    // Two parts, cut like the rest. The grip in front marks it as yours.
                    className="items-stretch gap-(--cut,2px) overflow-clip border-0 bg-transparent p-0"
                  >
                    <SortableHandle className="h-auto w-9 rounded-none rounded-e-cut bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground focus-visible:-outline-offset-4 focus-visible:outline-primary-foreground" />
                    <div className="flex min-w-0 flex-1 items-start gap-1 rounded-s-cut border border-transparent bg-block p-1.5 ps-3 text-secondary-foreground">
                      <div className="min-w-0 flex-1 py-1.5">
                        <p className="wrap-anywhere whitespace-pre-line select-text">{piece.text}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{piece.answer.name}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        data-slot="splice-remove"
                        aria-label={fillLabel(locale, labels.remove, { position: index + 1 })}
                        onClick={() => giveBack(item, index)}
                        className="text-current"
                      >
                        <XIcon aria-hidden="true" />
                      </Button>
                    </div>
                  </SortableItem>
                );
              })}
            </Sortable>
          ) : (
            <p className="grid min-h-24 place-items-center rounded-lg border border-transparent bg-block p-4 text-center text-balance text-muted-foreground">{String(labels.empty)}</p>
          )}
          {children ? <div className="mt-3 flex flex-wrap gap-2">{children}</div> : null}
        </section>
      </div>
    </div>
  );
}

export { Splice, spliceText, togglePiece };
export type { SpliceAnswer, SplicePiece } from './pieces.ts';
