'use client';

import { useState } from 'react';
import { AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-storm-track-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 16px;margin-bottom:10px;direction:initial}
.sp-storm-track-head b{display:block;font-size:26px;line-height:1.15;letter-spacing:-.02em}
.sp-storm-track-head span{font-size:13px;color:var(--sp-quiet)}
.sp-storm-track-step{min-height:40px;min-width:126px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-storm-track-step:active{scale:.96}
.sp-storm-track-cone{fill:var(--sp-tone);opacity:.14}
.sp-storm-track-ring{fill:none;stroke:var(--sp-tone);stroke-width:1;stroke-dasharray:3 4;opacity:.75;transition:stroke-width 200ms,opacity 200ms}
.sp-storm-track-ring[data-on]{stroke-width:2;stroke-dasharray:none;opacity:1}
.sp-storm-track-past{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.sp-storm-track-ahead{fill:none;stroke:var(--sp-tone);stroke-width:2;stroke-dasharray:2 6;stroke-linecap:round}
.sp-storm-track-gone{fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.sp-storm-track-dot{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.75}
.sp-storm-track-next{fill:var(--sp-tone)}
.sp-storm-track-eye{fill:none;stroke:var(--sp-ink);stroke-width:3;stroke-linecap:round}
.sp-storm-track-eye circle{fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:2}
.sp-storm-track .sp-storm-track-date{font-weight:600;paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){.sp-storm-track-step,.sp-storm-track-ring{transition:none}}
@media (forced-colors:active){.sp-storm-track-cone{fill:GrayText}.sp-storm-track-step{border:1px solid}}
`;

export interface Day {
  name: string;
  /** The two measures. */
  x: number;
  y: number;
  /** For a day ahead: how far the truth may lie from the forecast. */
  give?: readonly [x: number, y: number];
}

export interface StormTrackProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** What has happened, oldest first. The last one is today. */
  past: readonly Day[];
  /** The forecast, one entry per day, each with its give. */
  ahead: readonly Day[];
  /** What the two measures are called, and what follows a number. */
  names: readonly [x: string, y: string];
  /** Written after a number of each measure, such as “%”. */
  units?: readonly [x: string, y: string];
}

/** Two measures travel across a plane like a storm. The forecast is a cone of growing circles that you step along day by day. */
export function StormTrack({ past, ahead, names, units = ['', ''], className, height = 290, ...props }: StormTrackProps) {
  const [step, setStep] = useState(0);
  const [shown = step] = useTween([step], 'settle');
  const all = [...past, ...ahead];
  const today = past.at(-1) as Day;
  const track = [today, ...ahead];
  const seen = track[step] as Day;
  const xDomain = nice(extent(all.flatMap(({ x, give }) => [x - (give?.[0] ?? 0), x + (give?.[0] ?? 0)])), { count: 4 });
  // Half a step of room below, so a low day never sits on the axis.
  const [low, high] = extent(all.flatMap(({ y, give }) => [y - (give?.[1] ?? 0), y + (give?.[1] ?? 0)]));
  const yDomain = nice([low - (high - low) / 8, high], { count: 4 });
  const read = (day: Day, axis: 0 | 1): string => `${formatNumber(axis ? day.y : day.x)}${units[axis]}`;
  const within = (day: Day): string => (day.give ? `Give or take ${formatNumber(day.give[0])}${units[0]} and ${formatNumber(day.give[1])}${units[1]}` : 'Measured');

  const place = (plot: Plot) => ({ x: linear(xDomain, [plot.left, plot.right]), y: linear(yDomain, [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="storm-track">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-storm-track', className)}
        height={height}
        margin={{ left: 40, right: 12, top: 22, bottom: 40 }}
        table={{ columns: ['Day', names[0], names[1], 'Give'], rows: all.map((day) => [day.name, read(day, 0), read(day, 1), within(day)]) }}
        before={() => (
          <div className="sp-storm-track-head" aria-live="polite">
            <div>
              <b>
                {read(seen, 1)}, {read(seen, 0)}
              </b>
              <span>
                {seen.name}. {step ? within(seen) : 'Measured today'}.
              </span>
            </div>
            <button type="button" className="sp-storm-track-step" onClick={() => setStep(step < ahead.length ? step + 1 : 0)}>
              {step < ahead.length ? 'Next day' : 'Back to today'}
            </button>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          return {
            count: all.length,
            at: (index) => [x(all[index]?.x ?? 0), y(all[index]?.y ?? 0)],
            find: (px, py) => {
              const far = all.map((day) => Math.hypot(x(day.x) - px, y(day.y) - py));
              return far.indexOf(Math.min(...far));
            },
            text: (index) => {
              const day = all[index] as Day;
              return `${day.name}: ${names[0]} ${read(day, 0)}, ${names[1]} ${read(day, 1)}, ${within(day)}`;
            },
            tip: (index) => (
              <>
                <b>{all[index]?.name}</b>
                {`${read(all[index] as Day, 1)}, ${read(all[index] as Day, 0)}`}
              </>
            ),
          };
        }}
      >
        {(plot) => {
          const { x, y } = place(plot);
          const at = (day: Day): Point => [x(day.x), y(day.y)];
          const rx = (day: Day): number => Math.abs(x(day.x + (day.give?.[0] ?? 0)) - x(day.x));
          const ry = (day: Day): number => Math.abs(y(day.y + (day.give?.[1] ?? 0)) - y(day.y));
          // A moment between two days: its place and how wide the doubt is there.
          const between = (time: number) => {
            const index = Math.max(0, Math.min(track.length - 2, Math.floor(time)));
            const [a, b] = [track[index] as Day, track[index + 1] as Day];
            const share = time - index;
            const mix = (from: number, to: number): number => from + (to - from) * share;
            return { cx: mix(x(a.x), x(b.x)), cy: mix(y(a.y), y(b.y)), rx: mix(rx(a), rx(b)), ry: mix(ry(a), ry(b)) };
          };
          const eye = between(shown);
          const gone: Point[] = [...track.slice(0, Math.floor(shown) + 1).map(at), [eye.cx, eye.cy]];
          return (
            <>
              <AxisY plot={plot} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <g className="sp-axis" textAnchor="middle">
                {x.ticks(4).map((value) => (
                  <text key={value} x={x(value)} y={plot.bottom + 18}>
                    {formatNumber(value)}
                    {units[0]}
                  </text>
                ))}
                <text x={plot.right} y={plot.bottom + 34} textAnchor="end">
                  {names[0]} →
                </text>
                <text x={0} y={10} textAnchor="start">
                  ↑ {names[1]}
                </text>
              </g>
              {/* Many discs under one opacity make one smooth cone. */}
              <g className="sp-storm-track-cone">
                {Array.from({ length: ahead.length * 12 + 1 }, (_, index) => (
                  <ellipse key={index} {...between(index / 12)} />
                ))}
              </g>
              {ahead.map((day, index) => (
                <ellipse key={day.name} className="sp-storm-track-ring" data-on={step === index + 1 || undefined} cx={x(day.x)} cy={y(day.y)} rx={rx(day)} ry={ry(day)} />
              ))}
              <path className="sp-storm-track-past" d={line(past.map(at), 'smooth')} />
              {past.slice(0, -1).map((day) => (
                <circle key={day.name} className="sp-storm-track-dot" cx={x(day.x)} cy={y(day.y)} r={3.5} />
              ))}
              <path className="sp-storm-track-ahead" d={line(track.map(at))} />
              <path className="sp-storm-track-gone" d={line(gone)} />
              {ahead.map((day) => (
                <circle key={day.name} className="sp-storm-track-next" cx={x(day.x)} cy={y(day.y)} r={3} />
              ))}
              <g transform={`translate(${eye.cx} ${eye.cy}) rotate(${shown * 180})`} className="sp-storm-track-eye">
                <path d="M-6 -1C-6 -10 4 -13 11 -9M6 1C6 10 -4 13 -11 9" />
                <circle r="6" />
              </g>
              <text className="sp-storm-track-date" x={eye.cx} y={eye.cy + 28} textAnchor="middle">
                {seen.name}
              </text>
            </>
          );
        }}
      </Chart>
    </>
  );
}
