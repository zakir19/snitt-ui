'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, ticks } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-unwound-day-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.sp-unwound-day-say{font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-unwound-day-say b{display:block;font-size:22px;line-height:1.2;color:var(--sp-ink)}
.sp-unwound-day .sp-unwound-day-button{flex:none;min-width:96px;min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-unwound-day-button:active{scale:.95}
.sp-unwound-day-bar{fill:var(--sp-1)}
.sp-unwound-day-bar[data-active]{fill:var(--sp-ink)}
.sp-unwound-day-track{fill:none;stroke-width:6;stroke:var(--sp-line)}
.sp-unwound-day-night{fill:none;stroke-width:6;stroke:var(--sp-ink)}
.sp-unwound-day-ring{fill:none;stroke:var(--sp-line);stroke-width:1}
.sp-unwound-day .sp-unwound-day-value{font-weight:700}
.sp-unwound-day-knob{position:absolute;width:44px;height:44px;margin:-22px;border-radius:50%;display:grid;place-items:center;cursor:ew-resize;touch-action:none}
.sp-unwound-day-knob::before{content:'';width:26px;height:26px;border-radius:50%;background:var(--sp-card);border:3px solid var(--sp-ink);box-shadow:0 3px 8px oklch(.2 .02 260/.3);transition:scale var(--sp-press)}
.sp-unwound-day-knob:active::before{scale:1.25}
.sp-unwound-day-knob::after{content:'';position:absolute;width:6px;height:6px;border-block-start:2px solid;border-inline-end:2px solid;rotate:45deg;translate:-1px 0}
@media (prefers-reduced-motion:reduce){.sp-unwound-day-button,.sp-unwound-day-knob::before{transition:none}}
@media (forced-colors:active){.sp-unwound-day-bar{fill:CanvasText}}
`;

export interface UnwoundDayProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** 24 numbers, one for each hour from midnight. */
  data: readonly number[];
  /** What is counted. */
  unit: string;
}

const hour = (i: number): string => `${String(i).padStart(2, '0')}:00`;

/**
 * The dial and everything on it, unrolled by `open` from 0 to 1. The baseline
 * is an arc that loses its curve, with noon in the middle and midnight at the
 * ends, so every bar keeps its own length all the way.
 */
function shape(plot: Plot, open: number, peak: number) {
  const wide = plot.right - plot.left;
  const radius = Math.min(wide, plot.bottom - plot.top) / 4.1;
  const long = 2 * Math.PI * radius * (1 - open) + (wide - 24) * open;
  const turn = 2 * Math.PI * (1 - open);
  // The straight axis is for comparing, so its bars get most of the height.
  const tall = radius * 0.95 * (1 - open) + (plot.bottom - plot.top - 56) * open;
  const raw = (share: number, out: number): Point => {
    const angle = share * turn;
    const [x, y] = turn < 0.001 ? [share * long, 0] : [(long / turn) * Math.sin(angle), (long / turn) * (1 - Math.cos(angle))];
    return [x + Math.sin(angle) * out, y - Math.cos(angle) * out];
  };
  // Fit the whole figure into the frame, whatever curve it has on the way.
  const edge = Array.from({ length: 49 }, (_, i) => [raw(i / 48 - 0.5, tall + 14), raw(i / 48 - 0.5, -20)]).flat();
  const xs = edge.map(([x]) => x);
  const ys = edge.map(([, y]) => y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const fit = Math.min(1, wide / (right - left), (plot.bottom - plot.top) / (bottom - top));
  const at = (share: number, out: number): Point => {
    const [x, y] = raw(share, out);
    return [(plot.left + plot.right) / 2 + (x - (left + right) / 2) * fit, (plot.top + plot.bottom) / 2 + (y - (top + bottom) / 2) * fit];
  };
  return { at, unit: tall / peak, width: (long / 24) * 0.68 };
}

/** A day on a 24 hour dial. Pull the end at midnight and it unrolls into a straight axis, from daily rhythm to exact comparison. */
export function UnwoundDay({ data, unit, label, height = 320, className, ...props }: UnwoundDayProps) {
  const [open, setOpen] = useState(0);
  const [held, setHeld] = useState(false);
  const from = useRef({ x: 0, open: 0 });
  // One spring for the dial and its knob, so the knob never leaves the end it holds.
  const [now = open] = useTween([open], held ? 'press' : { bounce: 0.12, duration: 800 });
  const drawn = Math.max(0, Math.min(1, now));
  const peak = Math.max(1, ...data);
  const busiest = data.indexOf(peak);
  const clamp = (value: number): number => Math.max(0, Math.min(1, value));
  const release = (): void => {
    if (!held) return;
    setHeld(false);
    setOpen((now) => (Math.abs(now - from.current.open) > 0.3 ? 1 - Math.round(from.current.open) : Math.round(from.current.open)));
  };
  const keys = (event: KeyboardEvent): void => {
    const to = { ArrowRight: open + 0.25, ArrowUp: open + 0.25, ArrowLeft: open - 0.25, ArrowDown: open - 0.25, Home: 0, End: 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setOpen(clamp(to));
  };

  return (
    <>
      <Style name="unwound-day">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-unwound-day', className)}
        height={height}
        margin={{ left: 2, right: 2, top: 8, bottom: 8 }}
        table={{ columns: ['Hour', unit], rows: data.map((value, i) => [hour(i), formatNumber(value)]) }}
        before={(plot) => (
          <div className="sp-unwound-day-head">
            <p className="sp-unwound-day-say" role="status">
              <b>{`${formatNumber(data[plot.active ?? busiest] ?? 0)} at ${hour(plot.active ?? busiest)}`}</b>
              {plot.active === null ? `${unit}, the busiest hour` : unit}
            </p>
            <button type="button" className="sp-unwound-day-button" onClick={() => setOpen(open > 0.5 ? 0 : 1)}>
              {open > 0.5 ? 'Roll up' : 'Unroll'}
            </button>
          </div>
        )}
        explore={(plot) => {
          const { at, unit: each } = shape(plot, open, peak);
          return {
            count: 24,
            at: (i) => at((i + 0.5) / 24 - 0.5, (data[i] ?? 0) * each),
            text: (i) => `${hour(i)}: ${formatNumber(data[i] ?? 0)} ${unit}`,
            tip: (i) => `${hour(i)}, ${formatNumber(data[i] ?? 0)}`,
            find: (px, py) => {
              const far = data.map((value, i) => {
                const [x, y] = at((i + 0.5) / 24 - 0.5, (value * each) / 2);
                return Math.hypot(px - x, py - y);
              });
              return far.indexOf(Math.min(...far));
            },
          };
        }}
        overlay={(plot) => {
          // Just past midnight’s end, so it does not sit on the last bar.
          const [x, y] = shape(plot, drawn, peak).at(0.53, 0);
          return (
            <div
              className="sp-unwound-day-knob"
              style={{ insetInlineStart: x, top: y }}
              data-grab=""
              role="slider"
              tabIndex={0}
              aria-label="Unroll the dial"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(open * 100)}
              aria-valuetext={open === 0 ? 'A dial' : open === 1 ? 'A straight axis' : `${Math.round(open * 100)} percent unrolled`}
              onPointerDown={(event: PointerEvent<HTMLElement>) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                from.current = { x: event.clientX, open };
                setHeld(true);
              }}
              onPointerMove={(event) => held && setOpen(clamp(from.current.open + (event.clientX - from.current.x) / 90))}
              onPointerUp={release}
              onPointerCancel={release}
              onKeyDown={keys}
            />
          );
        }}
      >
        {(plot) => <Dial plot={plot} data={data} now={drawn} peak={peak} />}
      </Chart>
    </>
  );
}

function Dial({ plot, data, now, peak }: { plot: Plot; data: readonly number[]; now: number; peak: number }) {
  const { at, unit, width } = shape(plot, now, peak);
  const arc = (from: number, to: number, out: number): string => line(Array.from({ length: 25 }, (_, i) => at(from + ((to - from) * i) / 24, out)));
  // The peak is written, and the runner up only when it does not stand next to it.
  const top = data.indexOf(Math.max(...data));
  const next = data.reduce((best, value, i) => (Math.abs(i - top) > 2 && value > (data[best] ?? -1) ? i : best), -1);
  return (
    <>
      {ticks(0, peak, 3).slice(1).map((value) => (
        <g key={value}>
          <path className="sp-unwound-day-ring" d={arc(-0.5, 0.5, value * unit)} />
          <text className="sp-axis" x={at(-0.5, value * unit)[0]} y={at(-0.5, value * unit)[1] - 4} opacity={Math.max(0, now * 4 - 3)} style={{ fill: 'var(--sp-quiet)' }}>
            {formatNumber(value)}
          </text>
        </g>
      ))}
      <path className="sp-unwound-day-track" d={arc(-0.5, 0.5, -5)} />
      <path className="sp-unwound-day-night" d={arc(-0.5, -0.25, -5)} />
      <path className="sp-unwound-day-night" d={arc(0.25, 0.5, -5)} />
      {data.map((value, i) => {
        const share = (i + 0.5) / 24 - 0.5;
        const half = width / 2 / (24 * (width / 0.68) || 1);
        const corners = [at(share - half, 0), at(share - half, value * unit), at(share + half, value * unit), at(share + half, 0)];
        const [tx, ty] = at(share, value * unit + 9);
        return (
          <g key={i}>
            <path className="sp-unwound-day-bar" data-active={plot.active === i || undefined} d={`${line(corners)}Z`} />
            {(i === top || i === next) && (
              <text className="sp-unwound-day-value" x={tx} y={ty} dy="0.32em" textAnchor="middle">
                {formatNumber(value)}
              </text>
            )}
          </g>
        );
      })}
      <g className="sp-axis" textAnchor="middle">
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = at(h / 24 - 0.5, -19);
          return (
            <text key={h} x={x} y={y} dy="0.32em">
              {String(h).padStart(2, '0')}
            </text>
          );
        })}
      </g>
    </>
  );
}
