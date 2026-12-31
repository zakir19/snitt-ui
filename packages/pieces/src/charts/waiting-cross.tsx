'use client';

import { useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisX, AxisY, Chart, Key, useTween, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { area, line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-waiting-cross-band{fill:var(--sp-1);opacity:.13}
.sp-waiting-cross-in,.sp-waiting-cross-out{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.sp-waiting-cross-in{stroke:var(--sp-1)}
.sp-waiting-cross-out{stroke:var(--sp-2)}
.sp-waiting-cross-arm{stroke:var(--sp-ink);stroke-width:2;stroke-dasharray:1;animation:sp-waiting-cross-grow 320ms var(--sp-out) both}
.sp-waiting-cross-arm[data-level]{animation-delay:110ms}
.sp-waiting-cross-end{stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round;animation:sp-waiting-cross-fade 120ms 360ms both}
.sp-waiting-cross-eye{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2}
.sp-waiting-cross-tag{animation:sp-waiting-cross-fade 160ms 240ms both}
.sp-waiting-cross-tag rect{fill:var(--sp-ink)}
.sp-chart .sp-waiting-cross-tag text{fill:var(--sp-paper);font-weight:600}
.sp-waiting-cross-pad{position:absolute;touch-action:pan-y;cursor:crosshair;border-radius:6px}
@keyframes sp-waiting-cross-grow{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes sp-waiting-cross-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-waiting-cross-arm,.sp-waiting-cross-end,.sp-waiting-cross-tag{animation:none}}
@media (forced-colors:active){.sp-waiting-cross-in,.sp-waiting-cross-out,.sp-waiting-cross-arm,.sp-waiting-cross-end{stroke:CanvasText}.sp-waiting-cross-out{stroke-dasharray:5 4}}
`;

export interface WaitingCrossProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** Orders in and orders sent on each day, oldest first. */
  days: readonly { name: string; received: number; sent: number }[];
  /** Orders already waiting before the first day. */
  waiting?: number;
}

/** The running total at any moment, between two days as well. */
const at = (series: readonly number[], time: number): number => {
  const day = Math.min(series.length - 2, Math.floor(time));
  return (series[day] ?? 0) + ((series[day + 1] ?? 0) - (series[day] ?? 0)) * (time - day);
};
/** When a running total reached a number. Nothing, when it has not yet. */
const when = (series: readonly number[], count: number): number | null => {
  if (count <= (series[0] ?? 0)) return 0;
  const day = series.findIndex((value) => value >= count);
  if (day < 0) return null;
  const before = series[day - 1] ?? 0;
  return day - 1 + (count - before) / ((series[day] ?? 0) - before || 1);
};

/** Orders in and orders sent form a band. A cross inside it reads two things at once: upright, how many wait, and level, how long. */
export function WaitingCross({ label, days, waiting = 0, className, ...props }: WaitingCrossProps) {
  const count = days.length;
  const received = days.reduce((totals, day) => [...totals, (totals.at(-1) ?? 0) + day.received], [waiting]);
  const sent = days.reduce((totals, day) => [...totals, (totals.at(-1) ?? 0) + day.sent], [0]);
  const top = nice([0, received.at(-1) ?? 1], { count: 4, zero: true })[1];
  // Until someone points, the cross stands where the band is widest.
  const widest = received.reduce((best, value, index) => (value - (sent[index] ?? 0) > (received[best] ?? 0) - (sent[best] ?? 0) ? index : best), 0);
  const home = { time: Math.min(widest, count * 0.72), share: 0.5 };
  const [mark, setMark] = useState<typeof home | null>(null);
  // Counts the times somebody comes in, so the cross is drawn anew.
  const [drawn, setDrawn] = useState(0);
  const [time = home.time, share = home.share] = useTween([(mark ?? home).time, (mark ?? home).share], { bounce: 0, duration: 150 });

  const high = at(received, time);
  const low = at(sent, time);
  const level = low + (high - low) * share;
  const from = when(received, level) ?? 0;
  const until = when(sent, level);
  const long = (until ?? count) - from;
  const many = `${formatNumber(Math.round(high - low))} waiting`;
  // An arm that runs off an end of the chart only says the least it can be.
  const wait = `${level <= waiting || until === null ? 'over ' : ''}${formatNumber(long, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} days`;
  const dayName = days[Math.max(0, Math.min(count - 1, Math.ceil(time) - 1))]?.name ?? '';

  const scales = (plot: Plot) => ({ x: linear([0, count], [plot.left, plot.right]), y: linear([0, top], [plot.bottom, plot.top]) });
  const move = (next: typeof home): void => setMark({ time: Math.max(0, Math.min(count, next.time)), share: Math.max(0.02, Math.min(0.98, next.share)) });
  const point = (plot: Plot, event: PointerEvent): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const { x, y } = scales(plot);
    const when_ = x.invert(plot.left + ((event.clientX - box.left) / (box.width || 1)) * (plot.right - plot.left));
    const height = y.invert(plot.top + ((event.clientY - box.top) / (box.height || 1)) * (plot.bottom - plot.top));
    const t = Math.max(0, Math.min(count, when_));
    move({ time: t, share: (height - at(sent, t)) / (at(received, t) - at(sent, t) || 1) });
  };
  const keys = (event: KeyboardEvent): void => {
    const now = mark ?? home;
    const step = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1], Home: [-count, 0], End: [count, 0] }[event.key];
    if (event.key === 'Escape') setMark(null);
    if (!step) return;
    event.preventDefault();
    move({ time: now.time + (step[0] ?? 0), share: now.share + (step[1] ?? 0) });
  };

  return (
    <>
      <Style name="waiting-cross">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-waiting-cross', className)}
        height={300}
        margin={{ top: 28, right: 10, bottom: 26, left: 40 }}
        table={{ columns: ['Day', 'Received', 'Sent', 'Waiting at the end'], rows: days.map((day, index) => [day.name, day.received, day.sent, (received[index + 1] ?? 0) - (sent[index + 1] ?? 0)]) }}
        before={() => (
          <Key
            items={[
              { name: 'Orders received', color: 'var(--sp-1)' },
              { name: 'Orders sent', color: 'var(--sp-2)' },
            ]}
          />
        )}
        overlay={(plot) => (
          <div
            className="sp-waiting-cross-pad"
            style={{ left: plot.left, top: plot.top, width: plot.right - plot.left, height: plot.bottom - plot.top }}
            role="slider"
            tabIndex={0}
            aria-label={`${label}: move across for the day, up and down for the order`}
            aria-valuemin={0}
            aria-valuemax={count}
            aria-valuenow={Number(time.toFixed(1))}
            aria-valuetext={`${dayName}: ${many}, ${wait}`}
            onPointerEnter={() => setDrawn((old) => old + 1)}
            onPointerDown={(event) => point(plot, event)}
            onPointerMove={(event) => point(plot, event)}
            onPointerLeave={() => setMark(null)}
            onKeyDown={keys}
            onBlur={() => setMark(null)}
          />
        )}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const curve = (series: readonly number[]): Point[] => series.map((value, index) => [x(index), y(value)]);
          const eye: Point = [x(time), y(level)];
          const arms: readonly { end: Point; level?: boolean; open?: boolean }[] = [
            { end: [eye[0], y(high)] },
            { end: [eye[0], y(low)] },
            { end: [x(from), eye[1]], level: true, open: level <= waiting },
            { end: [x(until ?? count), eye[1]], level: true, open: until === null },
          ];
          const width = (text: string): number => text.length * 7 + 16;
          // Beside the end of the level arm, and under its middle where there is no room for that.
          const end = x(until ?? count);
          const beside = end + 10 + width(wait) <= plot.right;
          const tag = (text: string, cx: number, cy: number) => {
            const wide = width(text);
            const middle = Math.max(plot.left + wide / 2, Math.min(plot.right - wide / 2, cx));
            return (
              <g className="sp-waiting-cross-tag">
                <rect x={middle - wide / 2} y={cy - 11} width={wide} height="22" rx="6" />
                <text x={middle} y={cy} dy=".35em" textAnchor="middle">
                  {text}
                </text>
              </g>
            );
          };
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} ticks={days.map((day, index) => ({ at: x(index + 0.5), label: day.name }))} />
              <path className="sp-waiting-cross-band" d={area(curve(received), curve(sent))} />
              <path className="sp-waiting-cross-in" d={line(curve(received))} />
              <path className="sp-waiting-cross-out" d={line(curve(sent))} />
              <g key={drawn}>
                {arms.map((arm, index) => (
                  <g key={index}>
                    <path className="sp-waiting-cross-arm" data-level={arm.level || undefined} pathLength="1" d={line([eye, arm.end])} />
                    {/* A bar where the arm meets its line, an arrow where it runs on. */}
                    <path
                      className="sp-waiting-cross-end"
                      fill="none"
                      d={
                        arm.open
                          ? `M${arm.end[0] + (index === 2 ? 6 : -6)} ${arm.end[1] - 5}L${arm.end[0]} ${arm.end[1]}l${index === 2 ? 6 : -6} 5`
                          : arm.level
                            ? `M${arm.end[0]} ${arm.end[1] - 6}v12`
                            : `M${arm.end[0] - 6} ${arm.end[1]}h12`
                      }
                    />
                  </g>
                ))}
                <circle className="sp-waiting-cross-eye" cx={eye[0]} cy={eye[1]} r="4" />
                {tag(many, eye[0], y(high) - 18)}
                {beside ? tag(wait, end + 10 + width(wait) / 2, eye[1]) : tag(wait, (eye[0] + end) / 2, eye[1] + 20)}
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
