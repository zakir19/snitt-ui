'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { numberFormat } from '../../lib/intl.ts';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({
  up: 'up {change}, from {from} to {to}',
  down: 'down {change}, from {from} to {to}',
  flat: 'ends where it began, at {to}',
  range: 'lowest {low}, highest {high}',
  empty: 'no data',
});

export interface SparklineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The numbers, oldest first. `null` leaves a gap. */
  data: readonly (number | null)[];
  /** What the numbers are, for example “Orders, last 14 days”. The trend is added to it. */
  label: string;
  /**
   * A line, a line with the ground under it, or bars.
   * @default 'line'
   */
  variant?: 'line' | 'area' | 'bar';
  /** How to write the numbers in the spoken trend. */
  format?: Intl.NumberFormatOptions;
  /** Your translations of the spoken trend. */
  labels?: Partial<typeof defaultLabels>;
}

interface State {
  values: (number | null)[];
  low: number;
  high: number;
  /** How far, in steps, the picture still has to slide after new points pushed old ones out. */
  shift: number;
  /** The points being pushed out, drawn until they have left, so no hole opens behind the line. */
  lead: (number | null)[];
}

const DURATION = 250;

/** The bounds of what is drawn. Bars stand on zero, a line uses the whole height. */
function boundsOf(data: readonly (number | null)[], bar: boolean): { low: number; high: number } {
  const numbers = data.filter((value): value is number => value !== null && Number.isFinite(value));
  const low = Math.min(...numbers, ...(bar ? [0] : []));
  const high = Math.max(...numbers, ...(bar ? [0] : []));
  return numbers.length ? { low, high } : { low: 0, high: 1 };
}

/** By how many places the new list is the old one moved along, as when a new day arrives. */
function slid(before: readonly (number | null)[], after: readonly (number | null)[]): number {
  if (before.length !== after.length || before.length < 4) return 0;
  for (let by = 1; by <= 3; by += 1) {
    if (after.slice(0, -by).every((value, index) => value === before[index + by])) return by;
  }
  return 0;
}

/**
 * The line steps to new data in one even movement. When new points push old
 * ones out it slides along, otherwise each point goes to its new height.
 */
function useStep(data: readonly (number | null)[], bar: boolean): State {
  const signature = data.join();
  const target: State = { values: [...data], ...boundsOf(data, bar), shift: 0, lead: [] };
  const shown = useRef<State>(null);
  const [frame, setFrame] = useState<State | null>(null);

  useLayoutEffect(() => {
    const to = target;
    const from = shown.current;
    if (!from || bar || prefersReducedMotion() || from.values.length !== to.values.length || from.values.join() === signature) {
      shown.current = to;
      setFrame(null);
      return;
    }
    const by = slid(from.values, to.values);
    // A slide that is still on its way carries on from where it is.
    const away = by + from.shift;
    const passed = [...from.lead, ...from.values.slice(0, by)];
    const lead = away ? passed.slice(-Math.ceil(away)) : [];
    const start = performance.now();
    let request = 0;
    const step = (now: number): void => {
      const share = Math.min(1, Math.max(0, now - start) / DURATION);
      const mix = (a: number, b: number): number => a + (b - a) * share;
      const next: State = {
        values: to.values.map((value, index) => {
          const old = from.values[index];
          return by || value === null || old === null || old === undefined ? value : mix(old, value);
        }),
        low: mix(from.low, to.low),
        high: mix(from.high, to.high),
        shift: away * (1 - share),
        lead,
      };
      shown.current = share === 1 ? to : next;
      setFrame(share === 1 ? null : next);
      if (share < 1) request = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(request);
    // The signature stands for the data: a new array with the same numbers is no change.
    // `target` is new on every render; the signature says when the data in it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, bar]);

  return frame ?? target;
}

/** A small trend beside a number or in a table cell. Screen readers get the trend in words. */
function Sparkline({ data, label, variant = 'line', format, labels, className, ...props }: SparklineProps) {
  const text = useLabels('sparkline', defaultLabels, labels);
  const locale = useLocale();
  const state = useStep(data, variant === 'bar');

  const known = data.filter((value): value is number => value !== null && Number.isFinite(value));
  const write = (value: number): string => numberFormat(locale, format).format(value);
  let trend = text.empty;
  if (known.length) {
    const from = known[0]!;
    const to = known.at(-1)!;
    const change = from === 0 ? write(Math.abs(to - from)) : numberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(Math.abs(to - from) / Math.abs(from));
    const way = fillLabel(locale, to === from ? text.flat : to > from ? text.up : text.down, { from: write(from), to: write(to), change });
    const range = fillLabel(locale, text.range, { low: write(Math.min(...known)), high: write(Math.max(...known)) });
    trend = `${way}, ${range}`;
  }

  const count = state.values.length;
  const spread = state.high - state.low;
  /** Height from the top, in percent. A flat line sits in the middle. */
  const top = (value: number): number => (spread ? (1 - (value - state.low) / spread) * 100 : 50);
  const step = count > 1 ? 100 / (count - 1) : 0;
  const x = (index: number): number => (count > 1 ? (index + state.shift) * step : 50);

  // A gap in the data ends one run of the line and starts the next.
  const runs: [number, number][][] = [[]];
  [...state.lead, ...state.values].forEach((value, at) => {
    const index = at - state.lead.length;
    if (value === null || !Number.isFinite(value)) runs.push([]);
    else runs.at(-1)!.push([x(index), top(value)]);
  });
  const drawn = runs.filter((run) => run.length);
  const path = (run: [number, number][]): string => run.map(([px, py], index) => `${index ? 'L' : 'M'}${px.toFixed(2)},${py.toFixed(2)}`).join('');
  const last = drawn.at(-1)?.at(-1);
  const lastIndex = state.values.findLastIndex((value) => value !== null);

  return (
    <span
      data-slot="sparkline"
      role="img"
      aria-label={`${label}: ${trend}`}
      // Time runs with the reading direction: the picture is mirrored as a whole.
      className={cn('relative inline-block h-8 w-24 min-w-0 shrink-0 align-middle text-chart-1 rtl:-scale-x-100', className)}
      {...props}
    >
      {variant === 'bar' ? (
        <span className="absolute inset-0 flex gap-(--cut,2px)">
          {state.values.map((value, index) => {
            const zero = top(0);
            const end = value === null ? zero : top(value);
            // At least a sliver, so that zero is told apart from a gap.
            const from = Math.min(end, zero, 100 - (value === null ? 0 : 6));
            const to = 100 - Math.max(end, zero, from + (value === null ? 0 : 6));
            return (
              <span
                key={index}
                data-slot="sparkline-bar"
                data-last={index === lastIndex || undefined}
                className="min-w-0 flex-1 bg-[color-mix(in_oklab,currentColor_55%,var(--background))] [transition:clip-path_250ms_linear] data-last:bg-current motion-reduce:transition-none forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText] forced-colors:data-last:bg-[Highlight]"
                style={{ clipPath: `inset(${from}% 0 ${Math.max(0, to)}% 0 round 2px)` }}
              />
            );
          })}
        </span>
      ) : (
        // Inset by the radius of the last point, so nothing is cut off at the edges.
        <span className="absolute inset-1">
          <span className="absolute -inset-x-0 -inset-y-1 overflow-clip">
            <span className="absolute inset-x-0 inset-y-1">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="block size-full overflow-visible">
                {variant === 'area'
                  ? drawn.map((run, index) => (
                      <path key={index} d={`${path(run)}L${run.at(-1)![0].toFixed(2)},100L${run[0]![0].toFixed(2)},100Z`} fill="currentColor" fillOpacity={0.14} />
                    ))
                  : null}
                {drawn.map((run, index) => (
                  <path
                    key={index}
                    data-slot="sparkline-line"
                    // A run of one point still shows, as a dot.
                    d={run.length > 1 ? path(run) : `${path(run)}h0.01`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className="forced-colors:stroke-[CanvasText]"
                  />
                ))}
              </svg>
            </span>
          </span>
          {last ? (
            <span
              data-slot="sparkline-point"
              className="absolute size-2 -translate-1/2 rounded-full bg-current outline-2 outline-background forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText]"
              // The newest point stays at the edge while the line slides up to it.
              style={{ left: `${last[0] - state.shift * step}%`, top: `${last[1]}%` }} // lint-ok: logical - the whole picture is mirrored for right-to-left
            />
          ) : null}
        </span>
      )}
    </span>
  );
}

export { Sparkline };
