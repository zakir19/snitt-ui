'use client';

import { useId, useState } from 'react';
import { Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-candle-runway-head{display:grid;gap:2px;margin-bottom:4px;direction:initial}
.sp-candle-runway-head b{white-space:nowrap;font-size:24px;line-height:1.15;letter-spacing:-.02em}
.sp-candle-runway-head span{font-size:13px;color:var(--sp-quiet)}
.sp-candle-runway-rate{display:grid;gap:4px;margin-top:8px;font-size:13px;font-weight:600;direction:initial}
.sp-candle-runway-rate input{width:100%;height:28px;accent-color:var(--sp-tone)}
.sp-candle-runway-wax{fill:color-mix(in oklab,var(--sp-2) 16%,var(--sp-card));stroke:var(--sp-ink);stroke-width:1.5}
.sp-candle-runway-drip{fill:color-mix(in oklab,var(--sp-2) 16%,var(--sp-card));stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-candle-runway-notch{stroke:var(--sp-ink);stroke-width:1.5;stroke-linecap:round;opacity:.55;transition:translate var(--sp-move),opacity 150ms}
.sp-candle-runway-notch[data-week]{stroke-width:2;opacity:1}
.sp-candle-runway-date{transition:translate var(--sp-move)}
.sp-candle-runway-nail{transition:translate var(--sp-move)}
.sp-candle-runway-nail :is(path,circle){fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:1}
.sp-candle-runway .sp-candle-runway-nail text{font-weight:700}
.sp-candle-runway-nail[data-late] text{fill:var(--sp-bad-ink)}
.sp-candle-runway-brass{fill:var(--sp-2);stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-candle-runway-flame{transform-box:fill-box;transform-origin:50% 100%;animation:sp-candle-runway-flicker 1.700s ease-in-out infinite}
.sp-candle-runway-glow{fill:var(--sp-2);opacity:.16}
.sp-candle-runway-wick{stroke:var(--sp-ink);stroke-width:2;fill:none;stroke-linecap:round}
@keyframes sp-candle-runway-flicker{0%,100%{rotate:-2deg;scale:1 1}28%{rotate:3deg;scale:.94 1.07}55%{rotate:-1deg;scale:1.05 .95}76%{rotate:2deg;scale:.97 1.03}}
@media (prefers-reduced-motion:reduce){.sp-candle-runway-notch,.sp-candle-runway-date,.sp-candle-runway-nail{transition:none}.sp-candle-runway-flame{animation:none}}
@media (forced-colors:active){.sp-candle-runway-wax,.sp-candle-runway-drip{fill:Canvas;stroke:CanvasText}.sp-candle-runway-notch{stroke:CanvasText}}
`;

export interface CandleRunwayProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** Units on the shelf today. */
  stock: number;
  /** Units sold a day at first. */
  rate: number;
  /** Today as an ISO date. */
  today: string;
  /** Days a new delivery takes. A nail marks the last day to order. */
  lead?: number;
  /** What is counted, such as “hand warmers”. */
  unit: string;
}

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Stock as a candle with one notch for every day at today’s selling rate. Change the rate and the notches move, and so does the day it runs out. */
export function CandleRunway({ stock, rate: first, today, lead = 7, unit, label, className, height = 330, ...props }: CandleRunwayProps) {
  const [rate, setRate] = useState(first);
  const id = useId();
  const days = stock / rate;
  const full = Math.floor(days);
  const most = Math.max(first * 3, 4);
  const date = (after: number): string => {
    const [year = 0, month = 1, day = 1] = today.split('-').map(Number);
    const then = new Date(Date.UTC(year, month - 1, day + after));
    return `${WEEK[then.getUTCDay()]} ${then.getUTCDate()} ${MONTHS[then.getUTCMonth()]}`;
  };
  const order = full - lead;
  const says = `Runs out ${date(full)}, in ${full} days at ${rate} a day`;

  const shape = (plot: Plot) => {
    const cx = plot.left + (plot.right - plot.left) * 0.42;
    const top = plot.top;
    const unitHigh = (plot.bottom - top) / stock;
    return { cx, top, wide: 74, notch: (day: number): number => top + Math.min(stock, day * rate) * unitHigh };
  };

  return (
    <>
      <Style name="candle-runway">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-candle-runway', className)}
        height={height}
        margin={{ left: 0, right: 0, top: 58, bottom: 22 }}
        table={{ columns: ['Day', `${unit} left`], rows: Array.from({ length: full + 1 }, (_, day) => [date(day), formatNumber(stock - day * rate)]) }}
        before={() => (
          <div className="sp-candle-runway-head">
            <b aria-live="polite">Runs out {date(full)}</b>
            <span>
              {formatNumber(stock)} {unit} last {full} days at {rate} a day.
            </span>
            <label className="sp-candle-runway-rate">
              Sold a day: {rate}
              <input data-grab="" type="range" min={Math.max(1, Math.round(first / 3))} max={most} value={rate} aria-valuetext={says} onChange={(event) => setRate(Number(event.target.value))} />
            </label>
          </div>
        )}
        explore={(plot) => {
          const { cx, notch } = shape(plot);
          return {
            count: full + 1,
            at: (day) => [cx, notch(day)],
            find: (_, y) => Math.max(0, Math.min(full, Math.round(((y - plot.top) / (plot.bottom - plot.top)) * (stock / rate)))),
            text: (day) => `${date(day)}: ${formatNumber(stock - day * rate)} ${unit} left`,
          };
        }}
      >
        {(plot) => {
          const { cx, top, wide, notch } = shape(plot);
          const left = cx - wide / 2;
          const right = cx + wide / 2;
          const spacing = (plot.bottom - top) / days;
          // A date beside every week, or every second one when weeks crowd.
          const every = spacing * 7 >= 22 ? 7 : 14;
          return (
            <>
              <circle className="sp-candle-runway-glow" cx={cx} cy={top - 24} r={30} />
              <clipPath id={`${id}wax`}>
                <rect x={left} y={top} width={wide} height={plot.bottom - top} />
              </clipPath>
              <rect className="sp-candle-runway-wax" x={left} y={top} width={wide} height={plot.bottom - top} rx="3" />
              <g clipPath={`url(#${id}wax)`}>
                {Array.from({ length: Math.min(150, Math.floor(stock / Math.max(1, Math.round(first / 3)))) }, (_, index) => {
                  const day = index + 1;
                  const week = day % 7 === 0;
                  return (
                    <line
                      key={day}
                      className="sp-candle-runway-notch"
                      data-week={week || undefined}
                      x1={left}
                      x2={left + (week ? wide * 0.55 : wide * 0.24)}
                      y1="0"
                      y2="0"
                      style={{ translate: `0 ${notch(day).toFixed(1)}px`, opacity: day * rate > stock ? 0 : undefined }}
                    />
                  );
                })}
              </g>
              <path
                className="sp-candle-runway-drip"
                d={`M${left} ${top + 2}q0-7 9-6c8-6 20 2 28-1s20-4 28 1q9-1 9 6v20q-1 5-4.500 4.500t-3.500-5V${top + 9}q-8 5-18 2v9q0 4-3.500 4t-3.500-4v-9q-14 3-24-2v31q-.5 5-4.500 5t-4.500-5V${top + 8}q-9 1-12-6Z`}
              />
              <path className="sp-candle-runway-wick" d={`M${cx} ${top - 1}q-1-6 2-11`} />
              <g className="sp-candle-runway-flame">
                <path d={`M${cx + 2} ${top - 8}c-11-1-12-13-6-22c3-6 6-9 6-16c8 9 16 18 14 27c-1 8-7 12-14 11Z`} fill="var(--sp-8)" />
                <path d={`M${cx + 2} ${top - 9}c-6-1-6-8-3-13c2-4 4-5 4-9c5 6 9 11 7 16c-1 4-4 7-8 6Z`} fill="var(--sp-2)" />
              </g>
              <path className="sp-candle-runway-brass" d={`M${left - 14} ${plot.bottom}H${right + 14}q-1 9-12 10H${left - 2}q-11-1-12-10ZM${left - 6} ${plot.bottom + 10}H${right + 6}l5 8H${left - 11}Z`} />
              <g className="sp-axis">
                <text x={right + 12} y={top} dy=".32em">
                  Today
                </text>
                {Array.from({ length: Math.max(0, Math.floor((full - 4) / every)) }, (_, index) => (index + 1) * every).map((day) => (
                  <text key={day} className="sp-candle-runway-date" x={right + 12} dy=".32em" style={{ translate: `0 ${notch(day).toFixed(1)}px` }}>
                    {date(day).slice(4)}
                  </text>
                ))}
                <text x={right + 22} y={plot.bottom} dy="-.1em">
                  Empty
                </text>
              </g>
              <g className="sp-candle-runway-nail" data-late={order <= 0 || undefined} style={{ translate: `0 ${notch(Math.max(0, order)).toFixed(1)}px` }}>
                <path d={`M${left + 12} 0L${left - 8}-2.500V2.500Z`} />
                <circle cx={left - 11} cy="0" r="5" />
                <text x={left - 22} y="-2" textAnchor="end">
                  {order <= 0 ? 'Order' : 'Order by'}
                </text>
                <text x={left - 22} y="13" textAnchor="end">
                  {order <= 0 ? 'today' : date(order).slice(4)}
                </text>
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
