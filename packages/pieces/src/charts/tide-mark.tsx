'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { area, line, type Point } from '../kit/shape.ts';
import { hash } from '../kit/random.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-tide-mark-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
.sp-tide-mark-now{font-size:30px;font-weight:700;line-height:1.05;letter-spacing:-.02em}
.sp-tide-mark-note{font-size:12px;color:var(--sp-quiet)}
.sp-tide-mark .sp-tide-mark-pause{min-height:36px;padding:0 14px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-tide-mark-pause:active{scale:.95}
.sp-tide-mark-tank{fill:var(--sp-card)}
.sp-tide-mark-wall{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round}
.sp-tide-mark-water{fill:var(--sp-1);opacity:.22}
.sp-tide-mark-surface{fill:none;stroke:var(--sp-1);stroke-width:2.5;stroke-linejoin:round}
.sp-tide-mark-float{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2.5}
.sp-tide-mark-wrack{fill:none;stroke:var(--sp-ink);stroke-width:1.5;stroke-linecap:round}
.sp-tide-mark-weed{fill:var(--sp-ink)}
.sp-tide-mark-clump{opacity:.72}
.sp-tide-mark-clump{transform-box:fill-box;transform-origin:center}
.sp-tide-mark-wrack-group{animation:sp-tide-mark-lay 500ms var(--sp-out) both}
.sp-tide-mark-wrack-group[data-washed] .sp-tide-mark-clump{animation:sp-tide-mark-wash 1500ms var(--sp-both) calc(var(--i)*70ms) both}
.sp-tide-mark-wrack-group[data-washed] .sp-tide-mark-stamp{animation:sp-tide-mark-fade 700ms both}
.sp-tide-mark-ripple{fill:none;stroke:var(--sp-1);stroke-width:2.5;transform-box:fill-box;transform-origin:center;opacity:0;animation:sp-tide-mark-ripple 900ms var(--sp-out)}
.sp-tide-mark .sp-tide-mark-stamp{font-weight:700;font-size:12px}
@keyframes sp-tide-mark-lay{from{opacity:0}}
@keyframes sp-tide-mark-wash{25%{opacity:1;translate:-3px -11px;rotate:-24deg}55%{opacity:1;translate:-16px 3px;rotate:14deg}to{opacity:0;translate:-42px 16px;rotate:-30deg}}
@keyframes sp-tide-mark-fade{to{opacity:0}}
@keyframes sp-tide-mark-ripple{from{opacity:1;scale:1}to{opacity:0;scale:3.4}}
@media (prefers-reduced-motion:reduce){.sp-tide-mark-wrack-group,.sp-tide-mark-ripple{animation:none}.sp-tide-mark-wrack-group[data-washed]{display:none}.sp-tide-mark-wrack-group[data-washed] :is(.sp-tide-mark-clump,.sp-tide-mark-stamp){animation:none}.sp-tide-mark-pause{transition:none}}
@media (forced-colors:active){.sp-tide-mark-water{fill:GrayText}}
`;

export interface TideMarkProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** Every reading so far, oldest first. Add new ones at the end. `at` is a short time, unique in the list. */
  data: readonly { at: string; value: number }[];
  /** How many readings the tank shows at once. */
  span?: number;
  /** Written after a number. */
  unit?: string;
}

interface Mark {
  index: number;
  /** The reading that went over it, if one has. */
  washed: number | null;
}

const CLUMP = 18;

/** One stretch of wrack to the left of `right`: a wavy strand with a short frond hanging from it. */
function clump(right: number, level: number, seed: number): string {
  const wave = (hash(seed, 1) - 0.5) * 5;
  return `M${right} ${level}q${-CLUMP / 2} ${wave} ${-CLUMP} 0M${right - 8} ${level + wave * 0.45}q${(hash(seed, 2) - 0.5) * 5} 2 ${(hash(2, seed) - 0.5) * 9} ${3 + hash(seed, 5) * 3}`;
}

/** Local peaks, and for each the first later reading that reached higher. */
function peaks(values: readonly number[]): Mark[] {
  const marks: Mark[] = [];
  values.forEach((value, index) => {
    const around = values.slice(Math.max(0, index - 5), index + 6);
    if (index < 2 || index > values.length - 3 || Math.max(...around) !== value) return;
    const later = values.findIndex((other, at) => at > index && other > value);
    marks.push({ index, washed: later < 0 ? null : later });
  });
  return marks;
}

/** A live level in a tank of time. Each peak leaves a wrack line that stays until a higher one washes it away. */
export function TideMark({ data, span = 48, unit = 'cm', label, height = 270, className, ...props }: TideMarkProps) {
  const [held, setHeld] = useState<TideMarkProps['data'] | null>(null);
  const flow = useRef<SVGGElement>(null);
  const shown = held ?? data;
  const values = shown.map(({ value }) => value);
  const first = Math.max(0, shown.length - span - 1);
  const now = shown.at(-1);
  const domain = nice([0, extent(data.map(({ value }) => value))[1] * 1.08], { count: 4, zero: true });
  const marks = peaks(values).filter((mark) => mark.washed === null || values.length - mark.washed < 11);
  const best = marks.find((mark) => mark.washed === null);
  const last = useRef(now?.at);

  const place = (plot: Plot) => {
    const x = linear([first + 1, first + span], [plot.left, plot.right]);
    const y = linear(domain, [plot.bottom, plot.top]);
    return { x, y };
  };

  // A new reading pushes the whole tank of time one step along.
  useLayoutEffect(() => {
    if (last.current === now?.at) return;
    last.current = now?.at;
    const step = (flow.current?.ownerSVGElement?.width.baseVal.value ?? 300) / span;
    animate(flow.current, { translate: [`${step * 0.85}px 0`, '0 0'] }, { duration: 250, easing: 'linear' });
  }, [now?.at, span]);

  return (
    <>
      <Style name="tide-mark">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-tide-mark', className)}
        height={height}
        margin={{ left: 30, right: 48, top: 10, bottom: 10 }}
        table={{ columns: ['Time', unit], rows: shown.slice(-span).map(({ at, value }) => [at, formatNumber(value)]) }}
        before={() => (
          <div className="sp-tide-mark-head">
            <div>
              <div className="sp-tide-mark-now">{`${formatNumber(Math.round(now?.value ?? 0))} ${unit}`}</div>
              <div className="sp-tide-mark-note">{best ? `High mark ${formatNumber(Math.round(values[best.index] ?? 0))} ${unit} at ${shown[best.index]?.at}` : 'No high mark yet'}</div>
            </div>
            <button type="button" className="sp-tide-mark-pause" aria-pressed={held !== null} onClick={() => setHeld(held === null ? data : null)}>
              {held === null ? 'Pause' : 'Resume'}
            </button>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          const from = first + 1;
          return {
            count: Math.max(0, shown.length - from),
            at: (i) => [x(from + i), y(values[from + i] ?? 0)],
            text: (i) => `${shown[from + i]?.at}: ${formatNumber(Math.round(values[from + i] ?? 0))} ${unit}`,
          };
        }}
      >
        {(plot) => {
          const { x, y } = place(plot);
          const points: Point[] = values.slice(first).map((value, i) => [x(first + i), y(value)]);
          // Higher water wins: a mark that would crowd a higher one is not drawn.
          const taken: number[] = [];
          const clear = [...marks]
            .sort((a, b) => (values[b.index] ?? 0) - (values[a.index] ?? 0))
            .filter(({ index, washed }) => {
              const level = y(values[index] ?? 0);
              if (washed !== null) return true;
              if (taken.some((other) => Math.abs(other - level) < 14)) return false;
              taken.push(level);
              return true;
            });
          return (
            <>
              <AxisY plot={plot} lines={false} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <rect className="sp-tide-mark-tank" x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} />
              <svg x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} viewBox={`${plot.left} ${plot.top} ${plot.right - plot.left} ${plot.bottom - plot.top}`} overflow="hidden">
                <g ref={flow}>
                  <path className="sp-tide-mark-water" d={area(points, points.map(([px]) => [px, plot.bottom]), 'smooth')} />
                  <path className="sp-tide-mark-surface" d={line(points, 'smooth')} />
                </g>
              </svg>
              <path className="sp-tide-mark-wall" d={`M${plot.left} ${plot.top - 6}V${plot.bottom - 6}q0 6 6 6H${plot.right - 6}q6 0 6 -6V${plot.top - 6}`} />
              <svg x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} viewBox={`${plot.left} ${plot.top} ${plot.right - plot.left} ${plot.bottom - plot.top}`} overflow="hidden">
                {clear.map(({ index, washed }) => {
                  const level = y(values[index] ?? 0);
                  const start = Math.max(plot.left + 3, x(index));
                  return (
                    <g key={shown[index]?.at} className="sp-tide-mark-wrack-group" data-washed={washed !== null || undefined}>
                      {/* Clumps of weed, counted from the right wall so they do not crawl as time passes. Washed away one after another. */}
                      {Array.from({ length: Math.ceil((plot.right - start) / CLUMP) }, (_, i) => (
                        <g key={i} className="sp-tide-mark-clump" style={{ ['--i' as string]: i }}>
                          <path className="sp-tide-mark-wrack" d={clump(plot.right - i * CLUMP, level, (index % 97) * 31 + i)} />
                          {hash(i, index % 83) > 0.45 && <circle className="sp-tide-mark-weed" cx={plot.right - i * CLUMP - 12} cy={level + 4} r={1.4 + hash(index % 79, i)} />}
                        </g>
                      ))}
                    </g>
                  );
                })}
              </svg>
              {clear.map(({ index, washed }) => (
                <g key={shown[index]?.at} className="sp-tide-mark-wrack-group" data-washed={washed !== null || undefined}>
                  <path className="sp-tide-mark-wrack" d={`M${plot.right} ${y(values[index] ?? 0)}h7`} />
                  <text className="sp-tide-mark-stamp" x={plot.right + 10} y={y(values[index] ?? 0)} dy="0.32em">
                    {washed === null ? shown[index]?.at : ''}
                  </text>
                </g>
              ))}
              {/* The float rings when the water takes a mark. */}
              {marks.filter((mark) => mark.washed !== null).map(({ index }) => (
                <circle key={shown[index]?.at} className="sp-tide-mark-ripple" cx={plot.right} cy={y(values[index] ?? 0)} r={7} />
              ))}
              <circle className="sp-tide-mark-float" cx={plot.right} cy={0} r={6} style={{ translate: `0 ${y(now?.value ?? 0)}px`, transition: 'translate 250ms linear' }} />
            </>
          );
        }}
      </Chart>
    </>
  );
}
