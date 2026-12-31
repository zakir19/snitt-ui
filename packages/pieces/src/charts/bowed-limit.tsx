'use client';

import { useId, useRef, useState } from 'react';
import { AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { noise } from '../kit/random.ts';
import { formatNumber, linear } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - live readings come in from the right
const css = `
.sp-bowed-limit-bar{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px;direction:initial}
.sp-bowed-limit-now{font-size:13px;line-height:1.4;color:var(--sp-quiet);min-height:3.9em}
.sp-bowed-limit-now b{display:block;font-size:28px;line-height:1.2;font-weight:750;letter-spacing:-.02em;color:var(--sp-ink)}
.sp-bowed-limit-buttons{display:flex;gap:6px;flex:none}
.sp-bowed-limit-button{min-height:44px;min-width:44px;padding:0 14px;border-radius:10px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press),background-color 160ms,color 160ms}
.sp-bowed-limit-button:active{scale:.95}
.sp-bowed-limit-button[data-hot]{background:var(--sp-ink);border-color:var(--sp-ink);color:var(--sp-paper)}
.sp-bowed-limit-value{fill:none;stroke:var(--sp-1);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.sp-bowed-limit-string{fill:none;stroke:var(--sp-ink);stroke-width:1.75;stroke-linejoin:round;stroke-linecap:round}
.sp-bowed-limit-string[data-bent]{stroke:var(--sp-bad);stroke-width:2.25}
.sp-bowed-limit-post{fill:var(--sp-ink)}
.sp-bowed-limit .sp-bowed-limit-mark{font-weight:750;fill:var(--sp-bad-ink);paint-order:stroke;stroke:var(--sp-card);stroke-width:4px}
.sp-bowed-limit-head{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2}
@media (prefers-reduced-motion:reduce){.sp-bowed-limit-button{transition:none}}
@media (forced-colors:active){.sp-bowed-limit-value{stroke:Highlight}.sp-bowed-limit-string{stroke:CanvasText}}
`;

export interface BowedLimitProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** The lowest and highest reading that is all right. */
  limits?: readonly [low: number, high: number];
  /** What is measured, in a word or two. */
  name?: string;
  /** Written after a number. */
  unit?: string;
  /** The reading at a step. Give your own to show your data. */
  reading?: (step: number) => number;
  /** Seconds between readings. */
  every?: number;
}

const WINDOW = 40;
/** Air in a warehouse: it drifts, and now and then a door stands open. */
const air = (step: number): number => {
  const gust = Math.max(0, 1 - Math.abs((step % 29) - 24) / 3);
  const dry = Math.max(0, 1 - Math.abs((step % 47) - 9) / 3);
  return 50 + (noise(step * 0.22) - 0.5) * 11 + (noise(step * 0.9, 3) - 0.5) * 4 + gust * 17 - dry * 16;
};

/** The pieces of a taut string: it only touches the peaks that push it, and runs straight between them. */
function taut(points: readonly Point[]): Point[] {
  const hull: Point[] = [];
  for (const point of points) {
    while (hull.length > 1) {
      const [ax, ay] = hull.at(-2) as Point;
      const [bx, by] = hull.at(-1) as Point;
      if ((bx - ax) * (point[1] - ay) - (by - ay) * (point[0] - ax) < 0) break;
      hull.pop();
    }
    hull.push(point);
  }
  return hull;
}

/** Limits strung like bowstrings. A reading that breaks one bows it out by as much as it went over, and it stays bent until you have read it. */
export function BowedLimit({ limits = [40, 60], name = 'Warehouse humidity', unit = '%', reading = air, every = 0.5, className, height = 220, ...props }: BowedLimitProps) {
  const [low, high] = limits;
  const view = useId();
  const [time, setTime] = useState(WINDOW - 1 + 0.3);
  const [paused, setPaused] = useState(false);
  const [read, setRead] = useState({ upTo: -1, at: -10 });
  const clock = useRef(time);
  const stage = useRef<HTMLDivElement>(null);
  useFrame(
    stage,
    ({ delta, still }) => {
      if (still) return false;
      clock.current += delta / every;
      setTime(clock.current);
      return true;
    },
    { active: !paused },
  );

  const head = Math.floor(time);
  const first = Math.max(0, head - WINDOW + 1);
  // Every run over a limit leaves one peak: the furthest reading of that run.
  const peaks: { step: number; value: number; side: 1 | -1 }[] = [];
  for (let step = Math.max(0, head - WINDOW * 3); step <= head; step += 1) {
    const value = reading(step);
    const side = value > high ? 1 : value < low ? -1 : 0;
    if (!side) continue;
    const last = peaks.at(-1);
    if (last && last.side === side && step - last.step < 5) {
      if ((value - last.value) * side > 0) Object.assign(last, { step, value });
    } else peaks.push({ step, value, side });
  }
  const unread = peaks.filter(({ step }) => step > read.upTo);
  // A released string swings to and fro and dies away.
  const since = (time - read.at) * every;
  const swing = since < 0.9 ? Math.exp(-since * 6) * Math.cos(since * 34) : 0;
  const loose = peaks.filter(({ step }) => step <= read.upTo && step > read.upTo - WINDOW * 3);
  const said = (step: number): string => `${formatNumber(Math.round(reading(step)))}${unit}`;
  const worst = unread.at(-1);
  const scales = (plot: Plot) => ({ x: linear([time - WINDOW, time], [plot.left + 4, plot.right - 10]), y: linear([low - 18, high + 18], [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="bowed-limit">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-bowed-limit', className)}
        height={height}
        margin={{ left: 34, right: 6, top: 8, bottom: 8 }}
        table={{ columns: ['Reading', name, 'Limit'], rows: unread.map(({ value, side }, i) => [i + 1, `${Math.round(value)}${unit}`, side > 0 ? `over ${high}${unit}` : `under ${low}${unit}`]) }}
        before={() => (
          <div className="sp-bowed-limit-bar" ref={stage}>
            <p className="sp-bowed-limit-now">
              <b>{said(head)}</b>
              {unread.length ? `${unread.length} ${unread.length === 1 ? 'break' : 'breaks'} unread` : 'All inside limits'}
              <span className="sp-sr" role="status">{worst ? `${name} went to ${Math.round(worst.value)}${unit}` : ''}</span>
            </p>
            <div className="sp-bowed-limit-buttons">
              <button
                type="button"
                className="sp-bowed-limit-button"
                data-hot={unread.length > 0 || undefined}
                aria-disabled={!unread.length}
                onClick={() => unread.length && setRead({ upTo: head, at: paused ? -10 : clock.current })}
              >
                Mark read
              </button>
              <button type="button" className="sp-bowed-limit-button" onClick={() => setPaused(!paused)}>
                {paused ? 'Play' : 'Pause'}
              </button>
            </div>
          </div>
        )}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const [from, to] = [plot.left, plot.right];
          // The line ends where time is now, part of the way to the next reading.
          const now: Point = [x(time), y(reading(head) + (reading(head + 1) - reading(head)) * (time - head))];
          const points: Point[] = Array.from({ length: head - first + 1 }, (_, i) => first - 1 + i)
            .filter((step) => step >= 0)
            .map((step) => [x(step), y(reading(step))]);
          const string = (side: 1 | -1) => {
            const limit = side > 0 ? high : low;
            // Peaks that have left the picture wait at the post until somebody reads them.
            const held: Point[] = [
              ...unread.filter((peak) => peak.side === side).map(({ step, value }): [number, number] => [Math.max(from + 14, x(step)), value]),
              ...(swing ? loose.filter((peak) => peak.side === side).map(({ step, value }): [number, number] => [Math.max(from + 14, x(step)), limit + (value - limit) * swing]) : []),
            ].sort((a, b) => a[0] - b[0]);
            // Heights counted outwards from the chart, so one rule serves both strings.
            const hull = swing ? [[from, 0], ...held.map(([px, value]): Point => [px, (value - limit) * side]), [to, 0]] : taut([[from, 0], ...held.map(([px, value]): Point => [px, (value - limit) * side]), [to, 0]]);
            const bent = unread.some((peak) => peak.side === side);
            return (
              <g key={side}>
                <path className="sp-bowed-limit-string" data-bent={bent || undefined} d={line(hull.map(([px, out]) => [px ?? 0, y(limit + (out ?? 0) * side)]))} />
                <circle className="sp-bowed-limit-post" cx={from} cy={y(limit)} r="3.5" />
                <circle className="sp-bowed-limit-post" cx={to} cy={y(limit)} r="3.5" />
                {unread
                  .filter((peak) => peak.side === side)
                  .slice(-2)
                  .map(({ step, value }) => (
                    <text key={step} className="sp-bowed-limit-mark" textAnchor="middle" x={Math.max(from + 14, Math.min(to - 14, x(step)))} y={y(value) - side * 9 + 4}>
                      {`${Math.round(value)}${unit}`}
                    </text>
                  ))}
              </g>
            );
          };
          return (
            <>
              <AxisY plot={plot} lines={false} ticks={[low, (low + high) / 2, high].map((value) => ({ at: y(value), label: `${value}${unit}` }))} />
              <clipPath id={view}>
                <rect x={from} y="0" width={to - from} height={plot.height} />
              </clipPath>
              <path className="sp-bowed-limit-value" clipPath={`url(#${view})`} d={line([...points, now], 'smooth')} />
              {string(1)}
              {string(-1)}
              <circle className="sp-bowed-limit-head" cx={now[0]} cy={now[1]} r="4.5" />
            </>
          );
        }}
      </Chart>
    </>
  );
}
