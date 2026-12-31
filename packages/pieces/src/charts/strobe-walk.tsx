'use client';

import { useRef, useState } from 'react';
import { AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { useFrame } from '../kit/live.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-strobe-walk-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.sp-strobe-walk-when{font-size:24px;font-weight:700;line-height:1.15;letter-spacing:-.02em}
.sp-strobe-walk-say{font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-strobe-walk .sp-strobe-walk-button{flex:none;min-width:92px;min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-strobe-walk-button:active{scale:.95}
.sp-strobe-walk-trail{fill:none;stroke:var(--sp-edge);stroke-width:1;stroke-dasharray:1 4;stroke-linecap:round}
.sp-strobe-walk-ghost{fill:var(--sp-1);fill-opacity:.2;stroke:var(--sp-1);stroke-width:1.25}
.sp-strobe-walk-pin{fill:var(--sp-1)}
.sp-strobe-walk-flash{fill:none;stroke:var(--sp-1);stroke-width:2;opacity:0;transform-box:fill-box;transform-origin:center;animation:sp-strobe-walk-flash 320ms ease-out}
.sp-strobe-walk-walker{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2.5}
.sp-strobe-walk .sp-strobe-walk-week{font-weight:700;paint-order:stroke;stroke:var(--sp-paper);stroke-width:3.5px;stroke-linejoin:round}
@keyframes sp-strobe-walk-flash{from{opacity:1;scale:.8}to{opacity:0;scale:2.2}}
@media (prefers-reduced-motion:reduce){.sp-strobe-walk-flash{animation:none}.sp-strobe-walk-button{transition:none}}
@media (forced-colors:active){.sp-strobe-walk-ghost{stroke:CanvasText}.sp-strobe-walk-walker{fill:Highlight}.sp-strobe-walk-pin{fill:CanvasText}}
`;

export interface StrobeWalkProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** Two measures per step, oldest first, the steps evenly spaced in time. */
  data: readonly { name: string; x: number; y: number }[];
  /** Names of the two measures, the one along the bottom first. */
  measures: readonly [string, string];
  /** How long one step takes on screen, in milliseconds. */
  beat?: number;
}

/** Two measures walk through time and leave a dot at every step, like a strobe photo. Wide gaps are fast change, bunched dots a stall. */
export function StrobeWalk({ data, measures, beat = 180, label, height = 270, className, ...props }: StrobeWalkProps) {
  const last = data.length - 1;
  const [at, setAt] = useState(last);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useFrame(
    box,
    ({ delta, still }) => {
      const next = still ? last : Math.min(last, at + (delta * 1000) / beat);
      setAt(next);
      if (next >= last) setPlaying(false);
    },
    { active: playing },
  );

  const xs = nice(extent(data.map(({ x }) => x)), { count: 4 });
  const ys = nice(extent(data.map(({ y }) => y)), { count: 4 });
  const place = (plot: Plot) => ({ x: linear(xs, [plot.left + 8, plot.right - 8]), y: linear(ys, [plot.bottom - 6, plot.top + 6]) });
  // How far each step moved, as a share of the whole field.
  const stride = data.map((entry, i) => Math.hypot((entry.x - (data[i - 1]?.x ?? entry.x)) / (xs[1] - xs[0]), (entry.y - (data[i - 1]?.y ?? entry.y)) / (ys[1] - ys[0])));
  const usual = stride.reduce((sum, value) => sum + value, 0) / Math.max(1, last);
  const step = Math.floor(at + 0.001);
  const pace = step === 0 ? 'The start' : (stride[step] ?? 0) > usual * 1.4 ? 'Moving fast' : (stride[step] ?? 0) < usual * 0.55 ? 'Standing still' : 'Moving steadily';
  const now = data[step];

  return (
    <>
      <Style name="strobe-walk">{css}</Style>
      <div ref={box}>
        <Chart
          {...props}
          label={label}
          className={classes('sp-strobe-walk', className)}
          height={height}
          margin={{ left: 40, right: 8, top: 22, bottom: 40 }}
          table={{ columns: ['Step', ...measures], rows: data.map(({ name, x, y }) => [name, formatNumber(x), formatNumber(y)]) }}
          before={() => (
            <div className="sp-strobe-walk-head">
              <div>
                <p className="sp-strobe-walk-when">{now?.name}</p>
                <p className="sp-strobe-walk-say">{pace}</p>
              </div>
              <button
                type="button"
                className="sp-strobe-walk-button"
                onClick={() => {
                  if (!playing && at >= last) setAt(0);
                  setPlaying(!playing);
                }}
              >
                {playing ? 'Pause' : at >= last ? 'Play' : 'Go on'}
              </button>
            </div>
          )}
          explore={(plot) => {
            const { x, y } = place(plot);
            return {
              count: data.length,
              at: (i) => [x(data[i]?.x ?? 0), y(data[i]?.y ?? 0)],
              text: (i) => `${data[i]?.name}: ${measures[0]} ${formatNumber(data[i]?.x ?? 0)}, ${measures[1]} ${formatNumber(data[i]?.y ?? 0)}`,
              find: (px, py) => {
                const far = data.map((entry) => Math.hypot(px - x(entry.x), py - y(entry.y)));
                return far.indexOf(Math.min(...far));
              },
            };
          }}
        >
          {(plot) => {
            const { x, y } = place(plot);
            const spots: Point[] = data.map((entry) => [x(entry.x), y(entry.y)]);
            const from = spots[step] ?? [0, 0];
            const to = spots[step + 1] ?? from;
            const stretch = playing ? 1 + Math.min(0.9, (stride[step + 1] ?? 0) * 7) : 1;
            const walker: Point = [from[0] + (to[0] - from[0]) * (at - step), from[1] + (to[1] - from[1]) * (at - step)];
            return (
              <>
                <AxisY plot={plot} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
                <g className="sp-axis" textAnchor="middle">
                  {x.ticks(4).map((value) => <text key={value} x={x(value)} y={plot.bottom + 16}>{formatNumber(value)}</text>)}
                  <text x={plot.right} y={plot.bottom + 34} textAnchor="end">{`${measures[0]} →`}</text>
                  <text x={plot.left - 30} y={12} textAnchor="start">{`↑ ${measures[1]}`}</text>
                </g>
                <path className="sp-strobe-walk-trail" d={line([...spots.slice(0, step + 1), walker])} />
                {spots.slice(0, step + 1).map(([px, py], i) => (
                  <g key={i}>
                    {/* Exposures are thin, so where the walk stalls they pile up dark, as on a strobe photograph. */}
                    <circle className="sp-strobe-walk-ghost" cx={px} cy={py} r={10} />
                    <circle className="sp-strobe-walk-pin" cx={px} cy={py} r={2.5} />
                    {playing && <circle className="sp-strobe-walk-flash" cx={px} cy={py} r={10} />}
                  </g>
                ))}
                {/* In motion the walker smears along its way, the more the faster. */}
                <ellipse className="sp-strobe-walk-walker" rx={10 * stretch} ry={10 / Math.sqrt(stretch)} style={{ translate: `${walker[0]}px ${walker[1]}px`, rotate: `${Math.atan2(to[1] - from[1], to[0] - from[0])}rad` }} />
                {spots.slice(0, step + 1).map(([px, py], i) =>
                  i % 6 === 0 ? (
                    <text key={i} className="sp-strobe-walk-week" x={px} y={py - 15} textAnchor="middle">
                      {data[i]?.name.replace('Week ', 'w')}
                    </text>
                  ) : null,
                )}
              </>
            );
          }}
        </Chart>
      </div>
    </>
  );
}
