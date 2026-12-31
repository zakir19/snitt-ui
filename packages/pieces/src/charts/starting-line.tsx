'use client';

import { useState } from 'react';
import { AxisY, Chart, Key, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-starting-line-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.sp-starting-line .sp-starting-line-button{min-height:40px;padding:0 16px;border-radius:10px;border:1.5px solid var(--sp-ink);font-size:14px;font-weight:600;transition:scale var(--sp-press),background-color 140ms,color 140ms}
.sp-starting-line .sp-starting-line-button[aria-pressed=true]{background:var(--sp-ink);color:var(--sp-paper)}
.sp-starting-line-button:active{scale:.95}
.sp-starting-line-say{margin-top:8px;min-height:2.8em;font-size:13px;line-height:1.4;color:var(--sp-quiet);text-wrap:balance}
.sp-starting-line-run{transition:translate 620ms cubic-bezier(.55,-.22,.2,1.04) calc(var(--i)*70ms)}
.sp-starting-line-path{fill:none;stroke:var(--c);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-starting-line-dot{fill:var(--c);stroke:var(--sp-card);stroke-width:2}
.sp-starting-line .sp-starting-line-end{font-weight:700;paint-order:stroke;stroke:var(--sp-paper);stroke-width:3.5px;stroke-linejoin:round}
.sp-starting-line-paint{fill:var(--sp-ink);transition:opacity 200ms,scale var(--sp-pop);transform-box:fill-box;transform-origin:50% 100%}
.sp-starting-line-check{fill:var(--sp-paper)}
.sp-starting-line-paintwork{opacity:.18;transition:opacity 200ms}
.sp-starting-line[data-lined] .sp-starting-line-paintwork{opacity:1;transition:opacity 160ms 120ms}
.sp-starting-line-axis{transition:opacity 180ms 200ms}
.sp-starting-line-axis[data-off]{opacity:0;transition:opacity 80ms}
@media (prefers-reduced-motion:reduce){.sp-starting-line-run,.sp-starting-line-button{transition:none}}
@media (forced-colors:active){.sp-starting-line-path{stroke:CanvasText}}
`;

export interface StartingLineProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One product per entry: the month it launched (0 is the first) and its running total at the end of each month since. */
  data: readonly { name: string; launch: number; totals: readonly number[] }[];
  /** Names of the months along the calendar axis. */
  months: readonly string[];
  /** What is counted. */
  unit: string;
}

/** Each line starts at its own launch. Press the button and all of them run back to one start line, to compare them age for age. */
export function StartingLine({ data, months, unit, height = 250, className, ...props }: StartingLineProps) {
  const [lined, setLined] = useState(false);
  const domain = nice([0, Math.max(1, ...data.flatMap(({ totals }) => totals))], { count: 4, zero: true });
  // The youngest product sets the age at which everyone can be compared.
  const age = Math.min(...data.map(({ totals }) => totals.length));
  const leader = [...data].sort((a, b) => (b.totals[age - 1] ?? 0) - (a.totals[age - 1] ?? 0))[0];
  const place = (plot: Plot) => ({ x: linear([0, months.length], [plot.left, plot.right]), y: linear(domain, [plot.bottom, plot.top]) });
  const steps = data.flatMap(({ name, launch, totals }) => totals.map((total, i) => ({ name, launch, total, month: i + 1 })));

  return (
    <>
      <Style name="starting-line">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-starting-line', className)}
        data-lined={lined || undefined}
        height={height}
        margin={{ left: 42, right: 14, top: 14, bottom: 24 }}
        table={{ columns: ['Product', 'Months since launch', unit], rows: steps.map(({ name, month, total }) => [name, month, formatNumber(total)]) }}
        before={() => (
          <div className="sp-starting-line-head">
            <Key items={data.map(({ name }, i) => ({ name, color: `var(--sp-${i + 1})` }))} />
            <button type="button" className="sp-starting-line-button" aria-pressed={lined} onClick={() => setLined(!lined)}>
              Line up the launches
            </button>
            <p className="sp-starting-line-say" role="status" style={{ width: '100%' }}>
              {lined ? `At ${age} months old, ${leader?.name} had sold the most: ${formatNumber(leader?.totals[age - 1] ?? 0)} ${unit}.` : 'By the calendar, the newest product looks smallest.'}
            </p>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          return {
            count: steps.length,
            at: (i) => [x((steps[i]?.month ?? 0) + (lined ? 0 : (steps[i]?.launch ?? 0))), y(steps[i]?.total ?? 0)],
            text: (i) => `${steps[i]?.name}, month ${steps[i]?.month}: ${formatNumber(steps[i]?.total ?? 0)} ${unit}`,
            find: (px, py) => {
              const far = steps.map((step) => Math.hypot(px - x(step.month + (lined ? 0 : step.launch)), py - y(step.total)));
              return far.indexOf(Math.min(...far));
            },
          };
        }}
      >
        {(plot) => {
          const { x, y } = place(plot);
          // Numbers at the line ends push each other up when they end close together.
          const ends = data.map(({ launch, totals }, i) => ({ i, px: x(lined ? totals.length : launch + totals.length), py: y(totals.at(-1) ?? 0) - 9 })).sort((a, b) => b.py - a.py);
          ends.forEach((end, n) => {
            for (const other of ends.slice(0, n)) if (Math.abs(other.px - end.px) < 36 && other.py - end.py < 13) end.py = other.py - 13;
          });
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value, { notation: 'compact' }) }))} />
              <g className="sp-starting-line-paintwork">
                <rect className="sp-starting-line-paint" x={plot.left - 6} y={plot.top - 8} width={12} height={plot.bottom - plot.top + 8} />
                {Array.from({ length: Math.floor((plot.bottom - plot.top + 8) / 6) }, (_, i) => (
                  <rect key={i} className="sp-starting-line-check" x={plot.left - 6 + (i % 2) * 6} y={plot.top - 8 + i * 6} width={6} height={6} />
                ))}
              </g>
              {data.map(({ name, launch, totals }, index) => {
                const points: Point[] = [[x(launch), y(0)], ...totals.map((total, i): Point => [x(launch + i + 1), y(total)])];
                const end = points.at(-1) ?? [0, 0];
                return (
                  <g key={name} className="sp-starting-line-run" style={{ translate: `${lined ? plot.left - x(launch) : 0}px 0`, ...vars({ '--i': index, '--c': `var(--sp-${index + 1})` }) }}>
                    <path className="sp-starting-line-path" d={line(points, 'smooth')} />
                    <circle className="sp-starting-line-dot" cx={x(launch)} cy={y(0)} r={6} />
                    <circle className="sp-starting-line-dot" cx={end[0]} cy={end[1]} r={4} />
                    <text className="sp-starting-line-end" x={end[0]} y={ends.find((other) => other.i === index)?.py} textAnchor="end">
                      {formatNumber(totals.at(-1) ?? 0)}
                    </text>
                  </g>
                );
              })}
              <g className="sp-axis sp-starting-line-axis" textAnchor="middle" data-off={lined || undefined}>
                {months.map((month, i) => (i % 2 ? null : <text key={month} x={x(i + 0.5)} y={plot.bottom + 18}>{month}</text>))}
              </g>
              <g className="sp-axis sp-starting-line-axis" textAnchor="middle" data-off={!lined || undefined}>
                {[0, 3, 6, 9].map((month) => (
                  <text key={month} x={x(month)} y={plot.bottom + 18}>
                    {month ? `${month} mo` : 'Launch'}
                  </text>
                ))}
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
