'use client';

import { useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisY, Chart, useTween, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a strip of film with time on it, the cuts are placed from its left end
const css = `
.sp-spliced-out-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.sp-spliced-out-top b{display:block;font-size:22px;line-height:1.25;letter-spacing:-.02em}
.sp-spliced-out-top span{display:block;font-size:13px;color:var(--sp-quiet)}
.sp-spliced-out-do{flex:none;min-width:128px;min-height:40px;padding:0 14px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-spliced-out-do:active{scale:.96}
.sp-spliced-out-strip{fill:var(--sp-card)}
.sp-spliced-out-edge{stroke:var(--sp-edge);stroke-width:1.5}
.sp-spliced-out-hole{fill:var(--sp-soft)}
.sp-spliced-out-line{fill:none;stroke:var(--sp-1);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-spliced-out-trend{stroke:var(--sp-ink);stroke-width:1.5}
.sp-spliced-out-mean{stroke:var(--sp-ink);stroke-width:1.5;stroke-dasharray:2 4;stroke-linecap:round}
.sp-spliced-out-cut{stroke:var(--sp-ink);stroke-width:1.5;stroke-dasharray:5 3}
.sp-spliced-out-tab{fill:var(--sp-ink)}
.sp-spliced-out-tape{fill:var(--sp-2);fill-opacity:.32;stroke:var(--sp-2);stroke-width:1}
.sp-spliced-out-handle{position:absolute;width:28px;height:30px;margin-left:-14px;border-radius:6px;touch-action:none;cursor:ew-resize}
.sp-spliced-out-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:2px;font-size:12px;color:var(--sp-quiet)}
.sp-spliced-out-key svg{display:inline;margin-inline-end:6px;vertical-align:middle;stroke:var(--sp-ink);stroke-width:1.5}
@media (prefers-reduced-motion:reduce){.sp-spliced-out-do{transition:none}}
@media (forced-colors:active){.sp-spliced-out-line,.sp-spliced-out-trend,.sp-spliced-out-mean,.sp-spliced-out-cut{stroke:CanvasText}}
`;

export interface SplicedOutProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the line shows, in words. */
  label: string;
  /** One entry per day, oldest first. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “visits”. */
  unit: string;
  /** The first and last day of the stretch between the two cuts, at the start. */
  stretch: readonly [number, number];
}

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
const ease = (value: number): number => value * value * (3 - 2 * value);
const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/** The mean, and the straight line that lies closest, both over the days that are kept. */
function fit(values: readonly number[], days: readonly number[]) {
  const mean = days.reduce((sum, day) => sum + (values[day] ?? 0), 0) / (days.length || 1);
  const middle = days.reduce((sum, day) => sum + day, 0) / (days.length || 1);
  const spread = days.reduce((sum, day) => sum + (day - middle) ** 2, 0) || 1;
  const slope = days.reduce((sum, day) => sum + (day - middle) * ((values[day] ?? 0) - mean), 0) / spread;
  return { mean, slope, start: mean - slope * middle };
}

/** Two cuts mark an odd stretch. It lifts out, the ends join at a taped splice, and the average and the trend are worked again without it. */
export function SplicedOut({ label, data, unit, stretch, className, ...props }: SplicedOutProps) {
  const last = data.length - 1;
  const [cuts, setCuts] = useState<readonly [number, number]>(stretch);
  const [out, setOut] = useState(false);
  const [time = 0] = useTween([out ? 1 : 0], { bounce: 0, duration: 760 });
  // First it lifts, then the ends travel to meet.
  const lift = ease(clamp(time * 2.1));
  const close = ease(clamp((time - 0.3) / 0.7));
  const [first, final] = cuts;
  const gone = final - first + 1;

  const values = data.map((day) => day.value);
  const all = fit(values, values.map((_, day) => day));
  const kept = fit(values, values.map((_, day) => day).filter((day) => day < first || day > final));
  const now = { mean: mix(all.mean, kept.mean, close), slope: mix(all.slope, kept.slope, close), start: mix(all.start, kept.start, close) };
  const said = out ? kept : all;
  const top = (list: readonly number[]): number => nice([0, Math.max(1, ...list)], { count: 4, zero: true })[1];
  const tall = top(values);
  const short = top(values.filter((_, day) => day < first || day > final));
  // Without the odd stretch the rest has room to stand up.
  const max = mix(tall, short, close);

  const places = (plot: Plot) => {
    const x = linear([-0.5, data.length - gone * close - 0.5], [plot.left, plot.right]);
    const y = linear([0, max], [plot.bottom - 12, plot.top + 14]);
    /** Where a day stands now. Days after the cut slide up to the days before it. */
    const at = (day: number): number => x(day > final ? day - gone * close : day);
    return { x, y, at };
  };
  const put = (side: 0 | 1, day: number): void => {
    const to = Math.round(day);
    setCuts(side ? [first, Math.max(first, Math.min(last - 2, to))] : [Math.max(2, Math.min(final, to)), final]);
  };
  const drag = (plot: Plot, side: 0 | 1, event: PointerEvent<HTMLElement>): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.parentElement?.getBoundingClientRect();
    if (box) put(side, places(plot).x.invert(((event.clientX - box.left) / (box.width || 1)) * plot.width) + (side ? -0.5 : 0.5));
  };
  const keys = (side: 0 | 1, event: KeyboardEvent): void => {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    put(side, cuts[side] + by);
  };
  const figure = (value: number): string => formatNumber(Math.round(value));
  const slope = `${said.slope < 0 ? '−' : '+'}${formatNumber(Math.abs(said.slope), { maximumFractionDigits: 1 })}`;

  return (
    <>
      <Style name="spliced-out">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-spliced-out', className)}
        height={250}
        margin={{ top: 40, right: 2, bottom: 26, left: 36 }}
        initialWidth={320}
        table={{ columns: ['Day', unit, 'Counted'], rows: data.map((day, index) => [day.name, day.value, out && index >= first && index <= final ? 'cut out' : 'yes']) }}
        explore={(plot) => ({
          count: data.length,
          at: (day) => [places(plot).at(day), places(plot).y(values[day] ?? 0)],
          find: (px) => {
            const days = values.map((_, day) => day).filter((day) => !out || day < first || day > final);
            return days.reduce((best, day) => (Math.abs(places(plot).at(day) - px) < Math.abs(places(plot).at(best) - px) ? day : best), 0);
          },
          text: (day) => `${data[day]?.name}: ${values[day]} ${unit}${out && day >= first && day <= final ? ', cut out' : ''}`,
          tip: (day) => (
            <>
              <b>{`${figure(values[day] ?? 0)} ${unit}`}</b>
              {data[day]?.name}
            </>
          ),
        })}
        before={() => (
          <>
            <div className="sp-spliced-out-top">
              <div role="status">
                <b>{`${figure(said.mean)} a day`}</b>
                <span>{`trend ${slope} a day`}</span>
              </div>
              <button type="button" className="sp-spliced-out-do" onClick={() => setOut(!out)}>
                {out ? 'Splice it back' : 'Cut it out'}
              </button>
            </div>
            <div className="sp-spliced-out-key">
              <span>
                <svg width="16" height="4" aria-hidden="true">
                  <path d="M0 2H16" />
                </svg>
                Trend
              </span>
              <span>
                <svg width="16" height="4" aria-hidden="true">
                  <path d="M1 2H16" strokeDasharray="2 4" strokeLinecap="round" />
                </svg>
                Average
              </span>
              <span>{`${data[first]?.name} to ${data[final]?.name} ${out ? 'cut out' : 'between the cuts'}`}</span>
            </div>
          </>
        )}
        overlay={(plot) =>
          out ? null : (
            <>
              {([0, 1] as const).map((side) => (
                <div
                  key={side}
                  className="sp-spliced-out-handle"
                  style={{ left: places(plot).x(cuts[side] + (side ? 0.5 : -0.5)), top: plot.top - 30 }}
                  role="slider"
                  tabIndex={0}
                  aria-label={side ? 'Second cut, after' : 'First cut, before'}
                  aria-valuemin={0}
                  aria-valuemax={last}
                  aria-valuenow={cuts[side]}
                  aria-valuetext={data[cuts[side]]?.name}
                  onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                  onPointerMove={(event) => drag(plot, side, event)}
                  onKeyDown={(event) => keys(side, event)}
                />
              ))}
            </>
          )
        }
      >
        {(plot) => {
          const { x, y, at } = places(plot);
          const point = (day: number): Point => [at(day), y(values[day] ?? 0)];
          const run = (from: number, to: number): Point[] => values.slice(from, to + 1).map((_, index) => point(from + index));
          const height = plot.bottom - plot.top;
          /** A length of film from one day's edge to another's, with its holes. */
          const film = (from: number, to: number) => (
            <>
              <rect className="sp-spliced-out-strip" x={from} y={plot.top} width={Math.max(0, to - from)} height={height} />
              <path className="sp-spliced-out-edge" d={`M${from} ${plot.top}H${to}M${from} ${plot.bottom}H${to}`} />
              {Array.from({ length: Math.max(0, Math.floor((to - from) / 12)) }, (_, index) => (
                <g key={index} className="sp-spliced-out-hole">
                  <rect x={from + 4 + index * 12} y={plot.top + 4} width="5" height="5" rx="1" />
                  <rect x={from + 4 + index * 12} y={plot.bottom - 9} width="5" height="5" rx="1" />
                </g>
              ))}
            </>
          );
          const trend = (from: number, to: number) => (
            <line className="sp-spliced-out-trend" x1={at(from)} y1={y(now.start + now.slope * from)} x2={at(to)} y2={y(now.start + now.slope * to)} />
          );
          const left = x(first - 0.5);
          const right = x(final + 0.5 - gone * close);
          const splice = x(first - 0.5);
          return (
            <>
              {film(plot.left, left)}
              {film(right, plot.right)}
              <AxisY plot={plot} base={y(0)} ticks={linear([0, close > 0.5 ? short : tall], [0, 1]).ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <path className="sp-spliced-out-line" d={line(run(0, first - 1))} />
              <path className="sp-spliced-out-line" d={line(run(final + 1, last))} />
              {trend(0, first - 1)}
              {trend(final + 1, last)}
              <line className="sp-spliced-out-mean" x1={plot.left} x2={plot.right} y1={y(now.mean)} y2={y(now.mean)} />
              {/* The piece that comes out: up, a little askew, and away. */}
              {lift < 1 && (
                <g opacity={1 - lift * lift} transform={`translate(0 ${-34 * lift}) rotate(${-7 * lift} ${(left + x(final + 0.5)) / 2} ${plot.top + height / 2})`}>
                  {film(left, x(final + 0.5))}
                  <path className="sp-spliced-out-line" d={line(values.slice(first - 1, final + 2).map((value, index): Point => [x(first - 1 + index), y(value)]))} />
                  <path className="sp-spliced-out-cut" d={`M${left} ${plot.top - 6}V${plot.bottom}M${x(final + 0.5)} ${plot.top - 6}V${plot.bottom}`} />
                  {[left, x(final + 0.5)].map((cut, side) => (
                    <path key={side} className="sp-spliced-out-tab" d={`M${cut - 8} ${plot.top - 22}h16v10l-8 8l-8 -8Z`} />
                  ))}
                </g>
              )}
              <g opacity={close}>
                <path className="sp-spliced-out-line" d={line([point(first - 1), point(final + 1)])} />
              </g>
              {close > 0.55 && (
                // The tape comes down over the join once the ends have met.
                <g transform={`translate(${splice} ${plot.top + height / 2}) scale(${1 + (1 - clamp((close - 0.55) / 0.45)) * 0.5} 1)`} opacity={clamp((close - 0.55) / 0.3)}>
                  <path className="sp-spliced-out-cut" d={`M0 ${-height / 2 - 6}V${height / 2 + 6}`} />
                  <path className="sp-spliced-out-tape" d={`M-9 ${-height / 2 - 8}l3 3l3 -3l3 3l3 -3l3 3l3 -3V${height / 2 + 8}l-3 -3l-3 3l-3 -3l-3 3l-3 -3l-3 3Z`} />
                </g>
              )}
              <g className="sp-axis">
                <text x={plot.left} y={plot.bottom + 18}>
                  {data[0]?.name}
                </text>
                <text x={plot.right} y={plot.bottom + 18} textAnchor="end">
                  {data[last]?.name}
                </text>
              </g>
              {plot.active !== null && <circle cx={point(plot.active)[0]} cy={point(plot.active)[1]} r="4.500" fill="var(--sp-ink)" stroke="var(--sp-card)" strokeWidth="2" />}
            </>
          );
        }}
      </Chart>
    </>
  );
}
