'use client';

import { useId, useState } from 'react';
import { AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-split-ribbon{margin-block-end:40px}
.sp-split-ribbon-head{display:flex;flex-direction:column;gap:2px;margin-bottom:8px}
.sp-split-ribbon-lead{font-size:24px;font-weight:700;line-height:1.15;letter-spacing:-.02em}
.sp-split-ribbon-score{font-size:13px;color:var(--sp-quiet)}
.sp-split-ribbon-score i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline:0 5px}
.sp-split-ribbon-score span+span{margin-inline-start:14px}
.sp-split-ribbon-face{fill:var(--sp-1)}
.sp-split-ribbon-back{fill:var(--sp-2)}
.sp-split-ribbon-fold{fill:var(--sp-ink);opacity:.22}
.sp-split-ribbon-now,.sp-split-ribbon-then{fill:none;stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-split-ribbon-now{stroke:var(--sp-1)}
.sp-split-ribbon-then{stroke:var(--sp-2)}
.sp-split-ribbon-under{stroke:var(--sp-card);stroke-width:6;fill:none}
.sp-split-ribbon-ghost{fill:none;stroke:var(--sp-edge);stroke-width:1.5;stroke-dasharray:2 4}
.sp-split-ribbon-runner{stroke:var(--sp-card);stroke-width:2.5}
.sp-split-ribbon-knot{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2}
.sp-split-ribbon-replay{display:block;width:100%;height:36px;margin:2px 0 0;accent-color:var(--sp-ink);cursor:grab;direction:ltr}
.sp-split-ribbon-replay:active{cursor:grabbing}
`;

export interface SplitRibbonProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** Running totals, one entry per step, for this period and the one before. */
  data: readonly { name: string; now: number; then: number }[];
  /** Names of the two, this period first. */
  names?: readonly [string, string];
  /** Where the replay stands at first, from 0 to 1. */
  start?: number;
}

/** A race between two running totals. The ribbon between them turns over wherever the lead changes hands. */
export function SplitRibbon({ data, names = ['This year', 'Last year'], start = 1, label, height = 270, className, ...props }: SplitRibbonProps) {
  const last = Math.max(1, data.length - 1);
  const [at, setAt] = useState(start * last);
  const [shown = at] = useTween([at], 'press');
  const id = useId();
  const read = (key: 'now' | 'then', step: number): number => {
    const low = Math.floor(step);
    const a = data[low]?.[key] ?? 0;
    return a + ((data[low + 1]?.[key] ?? a) - a) * (step - low);
  };
  const gap = read('now', shown) - read('then', shown);
  const ahead = gap >= 0 ? 0 : 1;
  const domain = nice([0, Math.max(1, ...data.flatMap(({ now, then }) => [now, then]))], { count: 4, zero: true });
  const place = (plot: Plot) => ({ x: linear([0, last], [plot.left, plot.right]), y: linear(domain, [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="split-ribbon">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-split-ribbon', className)}
        height={height}
        margin={{ left: 34, right: 12, top: 12, bottom: 22 }}
        table={{ columns: ['Step', ...names], rows: data.map(({ name, now, then }) => [name, formatNumber(now), formatNumber(then)]) }}
        before={() => (
          <div className="sp-split-ribbon-head">
            <p className="sp-split-ribbon-lead">{Math.round(gap) === 0 ? 'Level' : `${names[ahead]} leads by ${formatNumber(Math.abs(Math.round(gap)))}`}</p>
            <p className="sp-split-ribbon-score">
              {(['now', 'then'] as const).map((key, i) => (
                <span key={key}>
                  <i style={{ background: `var(--sp-${i + 1})` }} />
                  {`${names[i]} ${formatNumber(Math.round(read(key, shown)))}`}
                </span>
              ))}
            </p>
          </div>
        )}
        overlay={(plot) => (
          <input
            type="range"
            className="sp-split-ribbon-replay"
            style={{ position: 'absolute', top: plot.height, insetInlineStart: plot.left - 8, width: plot.right - plot.left + 16 }}
            min={0}
            max={last}
            step={0.05}
            value={at}
            data-grab=""
            aria-label={`Replay the race, ${data[Math.round(at)]?.name}`}
            aria-valuetext={data[Math.round(at)]?.name}
            onChange={(event) => setAt(Number(event.target.value))}
          />
        )}
      >
        {(plot) => {
          const { x, y } = place(plot);
          const spots: { step: number; now: number; then: number }[] = [];
          data.forEach((entry, i) => {
            const next = data[i + 1];
            spots.push({ step: i, now: entry.now, then: entry.then });
            const a = entry.now - entry.then;
            const b = next ? next.now - next.then : a;
            if (next && a * b < 0) {
              const t = a / (a - b);
              const value = entry.now + (next.now - entry.now) * t;
              spots.push({ step: i + t, now: value, then: value });
            }
          });
          // The stretches between two crossings, each with one side of the ribbon facing us.
          const runs: (typeof spots)[] = [[]];
          spots.forEach((spot, i) => {
            runs.at(-1)?.push(spot);
            if (spot.now === spot.then && i > 0 && i < spots.length - 1) runs.push([spot]);
          });
          const path = (run: typeof spots, key: 'now' | 'then'): Point[] => run.map((spot) => [x(spot.step), y(spot[key])]);
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <clipPath id={id}>
                <rect x={plot.left - 6} y={0} width={x(shown) - plot.left + 6} height={plot.height} />
              </clipPath>
              <path className="sp-split-ribbon-ghost" d={line(path(spots, 'then'))} />
              <path className="sp-split-ribbon-ghost" d={line(path(spots, 'now'))} />
              <g clipPath={`url(#${id})`}>
                {runs.map((run, i) => {
                  const front = run.reduce((sum, spot) => sum + spot.now - spot.then, 0) >= 0;
                  const upper = path(run, front ? 'now' : 'then');
                  const lower = path(run, front ? 'then' : 'now');
                  const body = `${line(upper)}L${line([...lower].reverse()).slice(1)}Z`;
                  return (
                    <g key={i}>
                      <path className={front ? 'sp-split-ribbon-face' : 'sp-split-ribbon-back'} d={body} fillOpacity={0.72} />
                      <path className={front ? 'sp-split-ribbon-then' : 'sp-split-ribbon-now'} d={line(lower)} />
                      <path className="sp-split-ribbon-under" d={line(upper.slice(1, -1))} />
                      <path className={front ? 'sp-split-ribbon-now' : 'sp-split-ribbon-then'} d={line(upper)} />
                    </g>
                  );
                })}
                {spots.filter((spot, i) => i > 0 && spot.now === spot.then).map((spot) => (
                  <circle key={spot.step} className="sp-split-ribbon-knot" cx={x(spot.step)} cy={y(spot.now)} r={5} />
                ))}
              </g>
              {(['then', 'now'] as const).map((key) => (
                <circle key={key} className="sp-split-ribbon-runner" cx={x(shown)} cy={y(read(key, shown))} r={7} style={{ fill: `var(--sp-${key === 'now' ? 1 : 2})` }} />
              ))}
              <g className="sp-axis">
                <text x={plot.left} y={plot.bottom + 17}>{data[0]?.name}</text>
                <text x={plot.right} y={plot.bottom + 17} textAnchor="end">{data.at(-1)?.name}</text>
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
