'use client';

import { useRef, useState } from 'react';
import { AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { formatNumber, linear } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-cobweb-gap-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px;direction:initial}
.sp-cobweb-gap-head b{display:block;font-size:36px;line-height:1.05;letter-spacing:-.03em}
.sp-cobweb-gap-head span{font-size:13px;color:var(--sp-quiet)}
.sp-cobweb-gap-pause{flex:none;min-width:72px;min-height:36px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-cobweb-gap-pause:active{scale:.95}
.sp-cobweb-gap-line{fill:none;stroke:var(--sp-1);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-cobweb-gap-dot{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2}
.sp-cobweb-gap-silk{fill:none;stroke:var(--sp-edge);stroke-width:1.1;stroke-linecap:round}
.sp-cobweb-gap-spider{stroke:var(--sp-ink);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;fill:none}
.sp-cobweb-gap-spider circle{fill:var(--sp-ink);stroke:none}
.sp-cobweb-gap-age rect{fill:var(--sp-ink)}
.sp-cobweb-gap .sp-cobweb-gap-age text{fill:var(--sp-paper);font-size:13px;font-weight:700}
@media (prefers-reduced-motion:reduce){.sp-cobweb-gap-pause{transition:none}}
@media (forced-colors:active){.sp-cobweb-gap-silk{stroke:CanvasText}.sp-cobweb-gap-pause{border-color:ButtonText}}
`;

export interface CobwebGapProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** The reading at a minute. */
  value: (minute: number) => number;
  /** The top of the scale. */
  max: number;
  /** What a value counts, such as “orders an hour”. */
  unit: string;
  /** The newest minute there is data for. Leave it out to watch the demonstration, where the feed stops and comes back. */
  last?: number;
  /** The minute it is now, together with `last`. */
  now?: number;
}

/** Minutes of data across the chart. */
const SPAN = 30;
/** The demonstration: seconds in one round, when the feed stops, when it returns. */
const [ROUND, STOPS, BACK] = [13, 3, 10];
const PER_SECOND = 3;
const SPOKES = 8;
const RINGS = 5;
const clamp = (value: number): number => Math.max(0, Math.min(1, value));

/** A live line whose feed stops ends in a dot, and a cobweb spins across the empty stretch while the minutes pass. New data tears through it. */
export function CobwebGap({ value, max, unit, last, now, label, className, height = 250, ...props }: CobwebGapProps) {
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const run = useRef(7.5);
  const demo = last === undefined;
  const wake = useFrame(
    box,
    ({ delta, still }) => {
      if (!paused && !still) run.current += delta;
      setSeconds(run.current);
      return !paused;
    },
    { active: demo, still: 0 },
  );

  const clock = demo ? (seconds || 7.5) : 0;
  const cycle = clock % ROUND;
  const start = clock - cycle;
  const minute = demo ? 60 + clock * PER_SECOND : (now ?? last);
  // While the feed is down the newest reading stays where it was. On its return it catches up in under a second.
  const stopped = (start + STOPS) * PER_SECOND + 60;
  const catchUp = clamp((cycle - BACK) / 0.7);
  const newest = !demo ? last : cycle < STOPS ? minute : cycle < BACK ? stopped : stopped + (minute - stopped) * catchUp ** 2;
  const age = Math.round((minute - newest) * 1);
  const torn = demo && cycle >= BACK;
  // How old the silence was when it ended, which is how far the web got.
  const spun = torn ? (BACK - STOPS) * PER_SECOND : minute - newest;

  const scales = (plot: Plot) => ({ x: linear([minute - SPAN, minute], [plot.left, plot.right]), y: linear([0, max], [plot.bottom, plot.top]) });
  const points = (plot: Plot): Point[] => {
    const { x, y } = scales(plot);
    const from = Math.floor(minute - SPAN);
    const times = [minute - SPAN, ...Array.from({ length: Math.max(0, Math.ceil(newest - from) - 1) }, (_, index) => from + index + 1), newest];
    return times.map((time): Point => [x(time), y(value(time))]);
  };
  const reading = Math.round(value(newest));

  return (
    <>
      <Style name="cobweb-gap">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-cobweb-gap', className)}
        height={height}
        margin={{ left: 36, right: 2, top: 34, bottom: 10 }}
        table={{
          columns: ['Minutes ago', unit],
          rows: Array.from({ length: 6 }, (_, index) => [index * 5, index * 5 < minute - newest ? 'no data' : formatNumber(Math.round(value(minute - index * 5)))]),
        }}
        before={() => (
          <div className="sp-cobweb-gap-head" ref={box}>
            <div>
              <b>{formatNumber(reading)}</b>
              <span>
                {unit}
                <br />
                {age < 1 ? 'live' : `as of ${age} min ago`}
              </span>
            </div>
            {demo && (
              <button
                type="button"
                className="sp-cobweb-gap-pause"
                onClick={() => {
                  setPaused(!paused);
                  wake();
                }}
              >
                {paused ? 'Play' : 'Pause'}
              </button>
            )}
          </div>
        )}
        explore={(plot) => {
          const { x, y } = scales(plot);
          return {
            count: SPAN + 1,
            at: (index) => [x(minute - SPAN + index), y(value(Math.min(newest, minute - SPAN + index)))],
            text: (index) => {
              const time = minute - SPAN + index;
              return time > newest ? `${SPAN - index} minutes ago: no data` : `${SPAN - index} minutes ago: ${formatNumber(Math.round(value(time)))} ${unit}`;
            },
          };
        }}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const path = points(plot);
          const tip = path.at(-1) as Point;
          // The web is strung between the last dot and the far side, and stretches as that moves away.
          const left = torn ? x(stopped) : tip[0];
          const anchorY = torn ? y(value(stopped)) : tip[1];
          const wide = plot.right - left;
          const hub: Point = [left + wide * 0.54, anchorY * 0.3 + ((plot.top + plot.bottom) / 2) * 0.7];
          const tall = plot.bottom - plot.top;
          const rim: Point[] = [
            [left, anchorY],
            [left + wide * 0.16, plot.top + tall * 0.04],
            [left + wide * 0.66, plot.top],
            [plot.right, plot.top + tall * 0.14],
            [plot.right, plot.top + tall * 0.58],
            [plot.right - wide * 0.06, plot.bottom],
            [left + wide * 0.46, plot.bottom - tall * 0.04],
            [left + wide * 0.08, plot.bottom - tall * 0.16],
          ];
          const on = (spoke: number, share: number): Point => {
            const [ax, ay] = rim[spoke % SPOKES] as Point;
            return [hub[0] + (ax - hub[0]) * share, hub[1] + (ay - hub[1]) * share];
          };
          // Spokes first, then the spiral from the outside in, as a spider does it.
          const strands = [
            ...Array.from({ length: SPOKES }, (_, spoke) => ({ from: hub, to: on(spoke, 1), sag: 0 })),
            ...Array.from({ length: SPOKES * RINGS }, (_, index) => {
              const spoke = index % SPOKES;
              const share = 0.9 - (index / (SPOKES * RINGS)) * 0.76;
              return { from: on(spoke, share), to: on(spoke + 1, share - 0.76 / (SPOKES * RINGS)), sag: 0.14 };
            }),
          ];
          const done = clamp(spun / 20) * strands.length * (wide > 4 ? 1 : 0);
          const fallen = torn ? cycle - BACK : 0;
          const front = strands[Math.min(strands.length - 1, Math.floor(done))] as (typeof strands)[number];
          const part = done % 1;
          const spider: Point = done >= strands.length ? hub : [front.from[0] + (front.to[0] - front.from[0]) * part, front.from[1] + (front.to[1] - front.from[1]) * part];
          const pill = Math.max(plot.left + 62, Math.min(plot.right - 62, (tip[0] + plot.right) / 2));
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((tick) => ({ at: y(tick), label: formatNumber(tick) }))} />
              {Array.from({ length: Math.ceil(done) }, (_, index) => {
                const { from, to, sag } = strands[index] as (typeof strands)[number];
                const grown = clamp(done - index);
                const end: Point = [from[0] + (to[0] - from[0]) * grown, from[1] + (to[1] - from[1]) * grown];
                const middle: Point = [(from[0] + end[0]) / 2, (from[1] + end[1]) / 2];
                const bend: Point = [middle[0] + (hub[0] - middle[0]) * sag, middle[1] + (hub[1] - middle[1]) * sag + sag * 14];
                // Torn threads let go where the line went through, swing down from one end and fade.
                const gone = clamp(fallen * 1.4 - (index % 5) * 0.05);
                return (
                  <path
                    key={index}
                    className="sp-cobweb-gap-silk"
                    d={`M${from[0].toFixed(1)} ${from[1].toFixed(1)}Q${bend[0].toFixed(1)} ${bend[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`}
                    transform={gone ? `translate(0 ${(gone * gone * (30 + (index % 7) * 14)).toFixed(1)}) rotate(${(gone * (index % 2 ? 46 : -38)).toFixed(1)} ${from[0].toFixed(1)} ${from[1].toFixed(1)})` : undefined}
                    opacity={1 - gone}
                  />
                );
              })}
              <path className="sp-cobweb-gap-line" d={line(path)} />
              <circle className="sp-cobweb-gap-dot" cx={tip[0]} cy={tip[1]} r={5} />
              {done > 0 && fallen < 0.9 && (
                <g className="sp-cobweb-gap-spider" transform={`translate(${spider[0].toFixed(1)} ${(spider[1] + fallen * fallen * 260).toFixed(1)})`}>
                  {fallen > 0 && <path d={`M0 ${(-fallen * fallen * 260).toFixed(1)}V0`} strokeWidth="1" opacity=".4" />}
                  <path d="M-2-2l-5-4-3 3M-3 0l-7-1-2 3M-2 2l-6 2-1 4M-1 3l-3 5M2-2l5-4 3 3M3 0l7-1 2 3M2 2l6 2 1 4M1 3l3 5" />
                  <circle cy="1" r="4.500" />
                  <circle cy="-4" r="2.800" />
                </g>
              )}
              {age >= 1 && !torn && (
                <g className="sp-cobweb-gap-age" transform={`translate(${pill} ${plot.top - 20})`}>
                  <rect x="-60" y="-12" width="120" height="24" rx="12" />
                  <text textAnchor="middle" dy=".33em">
                    No data, {age} min
                  </text>
                </g>
              )}
            </>
          );
        }}
      </Chart>
    </>
  );
}
