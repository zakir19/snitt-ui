'use client';

import { useState } from 'react';
import { Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { useHold } from '../kit/hold.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const FALL = 'linear(0,.01 7%,.06 15%,.16 24%,.33 34%,.56 44%,.83 53%,1 58%,.95 64%,.93 69%,.95 74%,1 80%,.985 86%,.99 90%,1)';

const css = `
.sp-fallen-steps-head{margin-bottom:8px}
.sp-fallen-steps-say{font-size:13px;color:var(--sp-quiet)}
.sp-fallen-steps-say b{display:block;font-size:28px;line-height:1.15;letter-spacing:-.02em;color:var(--sp-ink)}
.sp-fallen-steps-press{position:absolute;inset:0;width:100%;border-radius:10px;touch-action:manipulation;user-select:none;-webkit-touch-callout:none}
.sp-fallen-steps-block,.sp-fallen-steps-tread{transition:transform var(--sp-settle) calc(var(--back)*28ms)}
.sp-fallen-steps[data-down] :is(.sp-fallen-steps-block,.sp-fallen-steps-tread){transition:transform 560ms ${FALL} calc(var(--i)*32ms)}
.sp-fallen-steps-mass{fill:var(--sp-soft);transition:opacity 260ms 200ms}
.sp-fallen-steps[data-down] .sp-fallen-steps-mass{opacity:0;transition:opacity 120ms}
.sp-fallen-steps-block{fill:var(--sp-1)}
.sp-fallen-steps-tread rect{fill:var(--sp-ink)}
.sp-fallen-steps .sp-fallen-steps-value{font-size:12px;font-weight:700;opacity:0;transition:opacity 100ms}
.sp-fallen-steps[data-down] .sp-fallen-steps-value{opacity:1;transition:opacity 200ms calc(var(--i)*32ms + 320ms)}
.sp-fallen-steps-floor{stroke:var(--sp-ink);stroke-width:2}
.sp-fallen-steps-hint{margin-top:6px;text-align:center;font-size:13px;color:var(--sp-quiet)}
@media (prefers-reduced-motion:reduce){.sp-fallen-steps .sp-fallen-steps-block,.sp-fallen-steps .sp-fallen-steps-tread{transition:none}}
@media (forced-colors:active){.sp-fallen-steps-block,.sp-fallen-steps-tread rect{fill:CanvasText}}
`;

export interface FallenStepsProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** What happened on each day, oldest first. */
  data: readonly { name: string; value: number }[];
  /** What is counted. */
  unit: string;
}

/** A running total as a staircase. Hold it and every step drops to the floor as that day’s bar, then climbs back when you let go. */
export function FallenSteps({ data, unit, height = 250, className, ...props }: FallenStepsProps) {
  const [down, setDown] = useState(false);
  const hold = useHold({ onStart: () => setDown(true), onEnd: () => setDown(false) });
  const totals = data.reduce<number[]>((list, { value }) => [...list, (list.at(-1) ?? 0) + value], []);
  const total = totals.at(-1) ?? 0;
  const best = Math.max(1, ...data.map(({ value }) => value));
  const place = (plot: Plot) => {
    const step = (plot.right - plot.left) / Math.max(1, data.length);
    const unitTall = (plot.bottom - plot.top) / (total || 1);
    // Fallen bars have a scale of their own, so that they can be told apart.
    return { step, unitTall, zoom: (total / best) * 0.78 };
  };

  return (
    <>
      <Style name="fallen-steps">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-fallen-steps', className)}
        data-down={down || undefined}
        height={height}
        margin={{ left: 2, right: 2, top: 18, bottom: 24 }}
        table={{ columns: ['Day', unit, 'Total so far'], rows: data.map(({ name, value }, i) => [name, formatNumber(value), formatNumber(totals[i] ?? 0)]) }}
        before={() => (
          <div className="sp-fallen-steps-head">
            <p className="sp-fallen-steps-say" role="status">
              <b>{down ? `Best day: ${formatNumber(best)}` : `${formatNumber(total)} ${unit}`}</b>
              {down ? `${unit} day by day, floor to top` : `added up since ${data[0]?.name}`}
            </p>
          </div>
        )}
        overlay={() => <button type="button" className="sp-fallen-steps-press" aria-pressed={down} aria-label="Hold to see each day on its own" data-grab="" {...hold} />}
      >
        {(plot) => {
          const { step, unitTall, zoom } = place(plot);
          return (
            <>
              {data.map(({ name, value }, i) => {
                const x = plot.left + i * step + 1.5;
                const under = (totals[i] ?? 0) - value;
                const tall = value * unitTall;
                const timing = vars({ '--i': i, '--back': data.length - 1 - i });
                return (
                  <g key={name}>
                    <rect className="sp-fallen-steps-mass" x={plot.left + i * step} y={plot.bottom - under * unitTall} width={step + 0.5} height={under * unitTall} />
                    <rect
                      className="sp-fallen-steps-block"
                      x={x}
                      y={plot.bottom - tall}
                      width={step - 3}
                      height={tall}
                      style={{ ...timing, transformOrigin: `0px ${plot.bottom}px`, transform: down ? `translateY(0px) scaleY(${zoom})` : `translateY(${-under * unitTall}px) scaleY(1)` }}
                    />
                    <g className="sp-fallen-steps-tread" style={{ ...timing, transform: `translateY(${-(down ? tall * zoom : (totals[i] ?? 0) * unitTall)}px)` }}>
                      <rect x={x} y={plot.bottom - 2} width={step - 3} height={4} rx={1} />
                      <text className="sp-fallen-steps-value" x={x + (step - 3) / 2} y={plot.bottom - 7} textAnchor="middle">
                        {formatNumber(value)}
                      </text>
                    </g>
                  </g>
                );
              })}
              <line className="sp-fallen-steps-floor" x1={plot.left} x2={plot.right} y1={plot.bottom + 3} y2={plot.bottom + 3} />
              <g className="sp-axis" textAnchor="middle">
                {data.map(({ name }, i) => (i % 3 ? null : <text key={name} x={plot.left + (i + 0.5) * step} y={plot.bottom + 20}>{name}</text>))}
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
