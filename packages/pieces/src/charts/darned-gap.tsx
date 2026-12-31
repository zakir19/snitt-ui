'use client';

import { useState } from 'react';
import { AxisX, AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-darned-gap-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin-bottom:8px;direction:initial}
.sp-darned-gap-key{font-size:13px;color:var(--sp-quiet)}
.sp-darned-gap-button{min-height:40px;padding:0 16px;border-radius:10px;border:1.5px solid var(--sp-edge);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-darned-gap-button:active{scale:.96}
.sp-darned-gap-line{fill:none;stroke:var(--sp-1);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-darned-gap-dot{fill:var(--sp-1)}
.sp-darned-gap-hole{fill:var(--sp-soft);stroke:var(--sp-edge);stroke-width:1.5;stroke-linejoin:round}
.sp-darned-gap-warp{fill:none;stroke:color-mix(in oklab,var(--sp-2) 52%,var(--sp-card));stroke-linecap:round;stroke-dasharray:1 2;stroke-dashoffset:1.01;transition:stroke-dashoffset 120ms var(--sp-both)}
.sp-darned-gap-weft{fill:none;stroke:var(--sp-2);clip-path:inset(-12px 100% -12px 0);transition:clip-path 120ms}
.sp-darned-gap-weft[data-back]{clip-path:inset(-12px 0 -12px 100%)}
.sp-darned-gap-halo{fill:none;stroke:var(--sp-card);stroke-width:8;stroke-linecap:round}
.sp-darned-gap-stitch{fill:none;stroke:var(--sp-ink);stroke-width:3;stroke-linecap:round;stroke-dasharray:6 7}
.sp-darned-gap-estimate{clip-path:inset(-20% 100% -20% 0);transition:clip-path 200ms}
.sp-darned-gap[data-darned] .sp-darned-gap-warp{stroke-dashoffset:0;transition:stroke-dashoffset 180ms var(--sp-both) calc(var(--i)*25ms)}
.sp-darned-gap[data-darned] .sp-darned-gap-weft{clip-path:inset(-12px 0 -12px 0);transition:clip-path 130ms var(--sp-both) calc(220ms + var(--i)*70ms)}
.sp-darned-gap[data-darned] .sp-darned-gap-estimate{clip-path:inset(-20% 0 -20% 0);transition:clip-path 320ms var(--sp-both) 780ms}
@media (prefers-reduced-motion:reduce){.sp-darned-gap .sp-darned-gap-warp,.sp-darned-gap .sp-darned-gap-weft,.sp-darned-gap .sp-darned-gap-estimate,.sp-darned-gap-button{transition:none!important}}
@media (forced-colors:active){.sp-darned-gap-hole,.sp-darned-gap-weft,.sp-darned-gap-warp{stroke:CanvasText}}
`;

export interface DarnedGapProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One entry per step. `null` where nothing was measured. */
  data: readonly { name: string; value: number | null }[];
  /** What a value counts, such as “visitors”. */
  unit: string;
}

/** The estimate across missing steps, on a straight path between its neighbours. */
function fill(data: DarnedGapProps['data']): number[] {
  return data.map(({ value }, index) => {
    if (value !== null) return value;
    let from = index;
    let to = index;
    while (from > 0 && data[from]?.value === null) from -= 1;
    while (to < data.length - 1 && data[to]?.value === null) to += 1;
    const a = data[from]?.value ?? data[to]?.value ?? 0;
    const b = data[to]?.value ?? a;
    return a + ((b - a) * (index - from)) / Math.max(1, to - from);
  });
}

/** A line with a real hole where data is missing. A button darns it, thread by thread, so the estimate never passes for a measurement. */
export function DarnedGap({ data, unit, className, height = 260, ...props }: DarnedGapProps) {
  const [darned, setDarned] = useState(false);
  const guess = fill(data);
  // A line says how things change, so the scale may start above zero and give the gap room.
  const domain = nice(extent(guess), { count: 4 });
  const missing = data.filter(({ value }) => value === null).length;
  const say = (value: number): string => formatNumber(Math.round(value));
  const text = (index: number): string => {
    if (data[index]?.value !== null) return `${data[index]?.name}: ${say(guess[index] ?? 0)} ${unit}`;
    return `${data[index]?.name}: not counted${darned ? `, about ${say(guess[index] ?? 0)} ${unit} estimated` : ''}`;
  };
  const place = (plot: Plot) => {
    const x = linear([0, Math.max(1, data.length - 1)], [plot.left, plot.right]);
    const y = linear(domain, [plot.bottom, plot.top]);
    return { x, y, points: guess.map((value, index): Point => [x(index), y(value)]) };
  };

  return (
    <>
      <Style name="darned-gap">{css}</Style>
      <Chart
        {...props}
        data-darned={darned || undefined}
        className={classes('sp-darned-gap', className)}
        height={height}
        margin={{ left: 40, right: 10 }}
        table={{ columns: ['Day', `Counted ${unit}`, 'Estimate'], rows: data.map(({ name, value }, index) => [name, value === null ? 'not counted' : say(value), value === null ? say(guess[index] ?? 0) : '']) }}
        before={() => (
          <div className="sp-darned-gap-bar">
            <span className="sp-darned-gap-key" role="status">
              {darned ? `Dashed stitch: estimate for ${missing} days` : `${missing} days were not counted`}
            </span>
            <button type="button" className="sp-darned-gap-button" onClick={() => setDarned(!darned)}>
              {darned ? 'Unpick the darn' : 'Darn the gap'}
            </button>
          </div>
        )}
        explore={(plot) => ({ count: data.length, at: (index) => place(plot).points[index] ?? [0, 0], text })}
      >
        {(plot) => {
          const { x, y, points } = place(plot);
          const start = Math.max(0, data.findIndex(({ value }) => value === null) - 1);
          let end = start + 1;
          while (end < data.length - 1 && data[end]?.value === null) end += 1;
          const [ax, ay] = points[start] ?? [0, 0];
          const [bx, by] = points[end] ?? [0, 0];
          const high = Math.min(ay, by) - 16;
          const low = Math.max(ay, by) + 16;
          const wide = bx - ax;
          // A worn outline through both loose ends: the same every time, so server and browser agree.
          const hole = `M${ax} ${ay}L${ax + wide * 0.08} ${high + 6}L${ax + wide * 0.3} ${high + 9}L${ax + wide * 0.5} ${high}L${ax + wide * 0.74} ${high + 7}L${bx - wide * 0.06} ${high + 3}L${bx} ${by}L${bx - wide * 0.09} ${low - 4}L${ax + wide * 0.66} ${low - 9}L${ax + wide * 0.44} ${low}L${ax + wide * 0.24} ${low - 8}L${ax + wide * 0.07} ${low - 2}Z`;
          // The patch is square to the cloth and a little larger than the hole. An odd number of threads, so its sides end alike.
          const columns = Math.max(3, Math.round(wide / 20) * 2 + 1);
          const gap = (wide - 6) / columns;
          const rows = Math.max(3, Math.round((low - high) / 16) * 2 + 1);
          const pitch = (low - high) / rows;
          const measured = points.map((point, index) => (data[index]?.value === null ? null : point));
          return (
            <>
              <AxisY plot={plot} base={y(domain[0])} ticks={y.ticks(4).map((value) => ({ at: y(value), label: say(value) }))} />
              <AxisX plot={plot} ticks={data.map(({ name }, index) => ({ at: x(index), label: name }))} />
              <path className="sp-darned-gap-hole" d={hole} />
              <path className="sp-darned-gap-line" d={line(measured)} />
              {/* Darning as it is done: upright threads first, anchored in the sound cloth, then rows woven over and under them. */}
              {Array.from({ length: columns }, (_, index) => {
                const at = ax + 3 + (index + 0.5) * gap;
                const ends = index % 2 ? [low + 6, high - 6] : [high - 6, low + 6];
                return <path key={index} className="sp-darned-gap-warp" pathLength={1} strokeWidth={gap * 0.42} style={vars({ '--i': index })} d={`M${at} ${ends[0]}V${ends[1]}`} />;
              })}
              {Array.from({ length: rows }, (_, row) => (
                <path key={row} className="sp-darned-gap-weft" data-back={row % 2 || undefined} style={vars({ '--i': row })} strokeWidth={pitch - 1.5} strokeDasharray={gap} strokeDashoffset={row % 2 ? gap : 0} d={`M${ax + 3} ${high + (row + 0.5) * pitch}h${wide - 6}`} />
              ))}
              {([[ax, ay], [bx, by]] as const).map(([cx, cy]) => (
                <circle key={cx} className="sp-darned-gap-dot" cx={cx} cy={cy} r={4.5} />
              ))}
              <g className="sp-darned-gap-estimate">
                <path className="sp-darned-gap-halo" d={`M${ax} ${ay}L${bx} ${by}`} />
                <path className="sp-darned-gap-stitch" d={`M${ax} ${ay}L${bx} ${by}`} />
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
