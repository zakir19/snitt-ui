'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisX, AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-spirit-slope-head{display:flex;flex-direction:column;margin-bottom:8px}
.sp-spirit-slope-rate{font-size:30px;font-weight:700;line-height:1.1;letter-spacing:-.02em}
.sp-spirit-slope-say{font-size:13px;color:var(--sp-quiet)}
.sp-spirit-slope-line{fill:none;stroke:var(--sp-1);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-spirit-slope-mark{fill:var(--sp-1)}
.sp-spirit-slope-body{fill:var(--sp-2);fill-opacity:.22;stroke:var(--sp-ink);stroke-width:1.5}
.sp-spirit-slope-cap{fill:var(--sp-2);stroke:var(--sp-ink);stroke-width:1.5}
.sp-spirit-slope-rail{fill:var(--sp-ink)}
.sp-spirit-slope-vial{fill:light-dark(oklch(.97 .08 120),oklch(.92 .13 120));stroke:oklch(.2 .02 260);stroke-width:1.5}
.sp-spirit-slope-bubble{fill:#fff;stroke:oklch(.2 .02 260);stroke-width:1.5}
.sp-spirit-slope-tick{stroke:oklch(.2 .02 260);stroke-width:1.5}
.sp-spirit-slope-foot{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2.5}
.sp-spirit-slope-end{position:absolute;width:44px;height:44px;margin:-22px;border-radius:50%;cursor:grab;touch-action:none}
.sp-spirit-slope-end:active{cursor:grabbing}
@media (forced-colors:active){.sp-spirit-slope-body,.sp-spirit-slope-vial,.sp-spirit-slope-bubble{fill:Canvas;stroke:CanvasText}}
`;

export interface SpiritSlopeProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** One number per step, oldest first, evenly spaced in time. */
  data: readonly { name: string; value: number }[];
  /** What a value counts. */
  unit: string;
  /** One step of time, in a word. */
  per?: string;
  /** The two steps the level rests on at first. */
  from?: number;
  /** The second of the two. */
  to?: number;
}

/** A spirit level laid between two points of a line. Its bubble drifts uphill and settles at the average change per step. */
export function SpiritSlope({ data, unit, per = 'week', from = 1, to = 6, label, height = 280, className, ...props }: SpiritSlopeProps) {
  const [ends, setEnds] = useState<[number, number]>([from, to]);
  const values = data.map(({ value }) => value);
  const last = data.length - 1;
  const rateOf = (a: number, b: number): number => ((values[b] ?? 0) - (values[a] ?? 0)) / (b - a || 1);
  const rate = rateOf(...ends);
  // The vial reads up to the steepest stretch of a few steps that the data holds. A root, so gentle slopes show too.
  const full = Math.max(1, ...values.map((_, i) => Math.abs(rateOf(i, Math.min(last, i + 4)) || 0)));
  const [least, most] = extent(values);
  const domain = nice([least - (most - least) * 0.15, most + (most - least) * 0.3], { count: 4 });
  const place = (plot: Plot) => ({ x: linear([0, last], [plot.left + 8, plot.right - 8]), y: linear(domain, [plot.bottom, plot.top]) });
  const put = (end: 0 | 1, step: number): void =>
    setEnds((old) => {
      const next: [number, number] = [...old];
      next[end] = end === 0 ? Math.max(0, Math.min(old[1] - 2, step)) : Math.min(last, Math.max(old[0] + 2, step));
      return next[end] === old[end] ? old : next;
    });
  const signed = `${rate > 0 ? '+' : rate < 0 ? '−' : ''}${formatNumber(Math.abs(rate), { maximumFractionDigits: 1 })}`;

  return (
    <>
      <Style name="spirit-slope">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-spirit-slope', className)}
        height={height}
        margin={{ left: 36, right: 6, top: 10, bottom: 24 }}
        table={{ columns: [per, unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        before={() => (
          <div className="sp-spirit-slope-head" role="status">
            <p className="sp-spirit-slope-rate">{`${signed} a ${per}`}</p>
            <p className="sp-spirit-slope-say">{`${unit}, on average from ${data[ends[0]]?.name} to ${data[ends[1]]?.name}`}</p>
          </div>
        )}
        overlay={(plot) => {
          const { x, y } = place(plot);
          return ([0, 1] as const).map((end) => {
            const move = (event: PointerEvent<HTMLElement>): void => {
              const box = event.currentTarget.parentElement?.getBoundingClientRect();
              if (box) put(end, Math.round(x.invert(((event.clientX - box.left) / (box.width || 1)) * plot.width)));
            };
            const keys = (event: KeyboardEvent): void => {
              const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -last, End: last }[event.key];
              if (step === undefined) return;
              event.preventDefault();
              put(end, ends[end] + step);
            };
            return (
              <div
                key={end}
                className="sp-spirit-slope-end"
                style={{ insetInlineStart: x(ends[end]), top: y(values[ends[end]] ?? 0) }}
                data-grab={end === 1 ? '' : undefined}
                role="slider"
                tabIndex={0}
                aria-label={end ? 'Where the level ends' : 'Where the level starts'}
                aria-valuemin={0}
                aria-valuemax={last}
                aria-valuenow={ends[end]}
                aria-valuetext={`${data[ends[end]]?.name}, ${formatNumber(values[ends[end]] ?? 0)} ${unit}`}
                onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && move(event)}
                onKeyDown={keys}
              />
            );
          });
        }}
      >
        {(plot) => {
          const { x, y } = place(plot);
          const points: Point[] = values.map((value, i) => [x(i), y(value)]);
          return (
            <>
              <AxisY plot={plot} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} ticks={data.map(({ name }, i) => ({ at: x(i), label: name }))} />
              <path className="sp-spirit-slope-line" d={line(points)} />
              {points.map(([px, py], i) => <circle key={i} className="sp-spirit-slope-mark" cx={px} cy={py} r={3} />)}
              <Level a={points[ends[0]] ?? [0, 0]} b={points[ends[1]] ?? [0, 0]} lean={Math.sign(rate) * Math.sqrt(Math.min(1, Math.abs(rate) / full))} />
            </>
          );
        }}
      </Chart>
    </>
  );
}

/** The tool itself, resting on the two points, and its bubble, which is slower than the body. */
function Level({ a, b, lean }: { a: Point; b: Point; lean: number }) {
  const [ax = a[0], ay = a[1], bx = b[0], by = b[1]] = useTween([...a, ...b], { bounce: 0.2, duration: 360 });
  const [bubble = lean] = useTween([lean], { bounce: 0.42, duration: 900 }, 0);
  const long = Math.hypot(bx - ax, by - ay);
  const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const body = long + 20;
  const vial = Math.min(96, long - 14);
  const run = Math.max(0, vial / 2 - 11);
  return (
    <>
      <g style={{ translate: `${(ax + bx) / 2}px ${(ay + by) / 2}px`, rotate: `${angle}deg` }}>
        {/* Clear in the middle, so the line stays in view, with its base on the two points. */}
        <rect className="sp-spirit-slope-body" x={-body / 2} y={-34} width={body} height={31} rx={5} />
        <rect className="sp-spirit-slope-cap" x={-body / 2} y={-34} width={9} height={31} rx={3} />
        <rect className="sp-spirit-slope-cap" x={body / 2 - 9} y={-34} width={9} height={31} rx={3} />
        <rect className="sp-spirit-slope-rail" x={-body / 2} y={-3} width={body} height={4} rx={1} />
        <rect className="sp-spirit-slope-vial" x={-vial / 2} y={-28} width={vial} height={19} rx={9.5} />
        <rect className="sp-spirit-slope-bubble" x={bubble * run - 10} y={-25.5} width={20} height={14} rx={7} />
        <path className="sp-spirit-slope-tick" d="M-12 -28v19M12 -28v19" />
      </g>
      <circle className="sp-spirit-slope-foot" cx={ax} cy={ay} r={7} />
      <circle className="sp-spirit-slope-foot" cx={bx} cy={by} r={7} />
    </>
  );
}
