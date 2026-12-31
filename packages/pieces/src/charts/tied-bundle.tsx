'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its sides are sides
const css = `
.sp-tied-bundle-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;min-height:44px;margin-bottom:4px}
.sp-tied-bundle-head b{font-size:24px;letter-spacing:-.02em}
.sp-tied-bundle-head span{font-size:13px;color:var(--sp-quiet)}
.sp-tied-bundle .sp-tied-bundle-name{font-size:12px;font-weight:550}
.sp-tied-bundle .sp-tied-bundle-value{font-size:12px;fill:var(--sp-quiet)}
.sp-tied-bundle-hole{fill:none;stroke:var(--sp-edge);stroke-width:1;stroke-dasharray:3 3;opacity:0;transition:opacity 160ms}
.sp-tied-bundle-hole[data-gone]{opacity:1;transition-delay:200ms}
.sp-tied-bundle-log{transition:translate var(--sp-move) var(--d)}
.sp-tied-bundle-wood{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:1.500}
.sp-tied-bundle-end{fill:none;stroke:var(--sp-card);stroke-width:1;opacity:.75}
.sp-tied-bundle-bed{fill:var(--sp-soft)}
.sp-tied-bundle-strap{fill:none;stroke:var(--sp-ink);stroke-width:2.500;stroke-linecap:round;stroke-dasharray:1;animation:sp-tied-bundle-wrap 520ms var(--sp-both) 320ms both}
.sp-tied-bundle-buckle{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2.500;animation:sp-tied-bundle-cinch var(--sp-pop) 800ms both;transform-box:fill-box;transform-origin:center}
.sp-tied-bundle-goal{stroke:var(--sp-ink);stroke-width:1.500;stroke-dasharray:3 3;transition:translate var(--sp-press)}
.sp-tied-bundle-flag{fill:var(--sp-ink);transition:translate var(--sp-press)}
.sp-tied-bundle .sp-tied-bundle-said{font-size:12px;font-weight:700;fill:var(--sp-paper)}
.sp-tied-bundle-tag{transition:translate var(--sp-move) 260ms}
.sp-tied-bundle-swing{animation:sp-tied-bundle-swing 900ms 420ms ease-out both}
.sp-tied-bundle-card{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.500}
.sp-tied-bundle .sp-tied-bundle-note{font-size:13px;font-weight:700}
.sp-tied-bundle-range:focus-visible{outline:2px solid var(--sp-ring);outline-offset:2px}
@keyframes sp-tied-bundle-wrap{from{stroke-dashoffset:1}}
@keyframes sp-tied-bundle-cinch{from{scale:0}}
@keyframes sp-tied-bundle-swing{0%{rotate:-16deg}30%{rotate:10deg}55%{rotate:-5deg}78%{rotate:2deg}100%{rotate:0deg}}
@media (prefers-reduced-motion:reduce){.sp-tied-bundle-log,.sp-tied-bundle-tag,.sp-tied-bundle-goal,.sp-tied-bundle-flag{transition:none}.sp-tied-bundle-strap,.sp-tied-bundle-buckle,.sp-tied-bundle-swing{animation:none}}
@media (forced-colors:active){.sp-tied-bundle-wood{fill:CanvasText;stroke:Canvas}}
`;

export interface TiedBundleProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref' | 'onChange'> {
  /** What the chart shows, in words. */
  label: string;
  /** One entry per part of the whole. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “sales”. */
  unit: string;
  /** What the parts are, in the plural. */
  things?: string;
  /** The share to reach at first, from 1 to 100. */
  defaultGoal?: number;
}

const ROW = 26;
const LOG = 18;

/** Set a share and a strap ties up the fewest large bars that reach it, laid end to end. A tag says how few that is. */
export function TiedBundle({ label, data, unit, things = 'products', defaultGoal = 60, className, ...props }: TiedBundleProps) {
  const [goal, setGoal] = useState(defaultGoal);
  const rows = [...data].sort((a, b) => b.value - a.value);
  const total = rows.reduce((sum, { value }) => sum + value, 0) || 1;
  const before = rows.map((_, index) => rows.slice(0, index).reduce((sum, { value }) => sum + value, 0));
  const count = Math.max(1, before.filter((sum) => (sum / total) * 100 < goal - 1e-9).length);
  const share = Math.round((((before[count - 1] ?? 0) + (rows[count - 1]?.value ?? 0)) / total) * 100);
  const bed = rows.length * ROW + 46;
  const layout = (plot: Plot) => {
    const x = (value: number): number => plot.left + (value / total) * (plot.right - plot.left);
    return { x };
  };

  return (
    <>
      <Style name="tied-bundle">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-tied-bundle', className)}
        height={bed + 100}
        margin={{ left: 92, right: 10 }}
        table={{ columns: ['Name', unit, 'Share so far'], rows: rows.map(({ name, value }, index) => [name, formatNumber(value), `${Math.round((((before[index] ?? 0) + value) / total) * 100)}%`]) }}
        before={() => (
          <p className="sp-tied-bundle-head" role="status">
            <b>{`${count} of ${rows.length}`}</b>
            <span>{`${things} make ${share}% of ${unit}`}</span>
          </p>
        )}
        overlay={(plot) => (
          <input
            type="range"
            className="sp-chart-range sp-tied-bundle-range"
            aria-label="Share goal"
            aria-valuetext={`${goal}%: ${count} of ${rows.length} ${things}`}
            min={1}
            max={100}
            value={goal}
            style={{ left: plot.left, width: plot.right - plot.left, top: bed - 26, height: 78 }}
            onChange={(event) => setGoal(Number(event.currentTarget.value))}
          />
        )}
      >
        {(plot) => {
          const { x } = layout(plot);
          const wide = x((before[count - 1] ?? 0) + (rows[count - 1]?.value ?? 0)) - plot.left;
          const at = plot.left + (goal / 100) * (plot.right - plot.left);
          const tag = Math.max(plot.left, Math.min(plot.right - 128, plot.left + wide - 64));
          const end = plot.left + wide + 3;
          return (
            <>
              <rect className="sp-tied-bundle-bed" x={plot.left} y={bed} width={plot.right - plot.left} height={28} rx={5} />
              <text className="sp-tied-bundle-value" x={0} y={bed + 18}>
                Bundle
              </text>
              {rows.map(({ name, value }, index) => {
                const y = 4 + index * ROW;
                const width = x(value) - plot.left;
                const tied = index < count;
                return (
                  <g key={name}>
                    <text className="sp-tied-bundle-name" x={0} y={y + 13}>
                      {name}
                    </text>
                    <rect className="sp-tied-bundle-hole" data-gone={tied || undefined} x={plot.left} y={y} width={width} height={LOG} rx={4} />
                    <text className="sp-tied-bundle-value" x={plot.left + width + 8} y={y + 13}>
                      {`${Math.round((value / total) * 100)}%`}
                    </text>
                    <g
                      className="sp-tied-bundle-log"
                      style={{ translate: tied ? `${(x(before[index] ?? 0) - plot.left).toFixed(2)}px ${bed + 5 - y}px` : '0 0', ...vars({ '--d': `${tied ? index * 45 : 0}ms` }) }}
                    >
                      <rect className="sp-tied-bundle-wood" x={plot.left} y={y} width={width} height={LOG} rx={4} />
                      {/* The sawn end, with its rings. */}
                      {width > 16 && <ellipse className="sp-tied-bundle-end" cx={plot.left + width - 5} cy={y + LOG / 2} rx={2.500} ry={5.500} />}
                    </g>
                  </g>
                );
              })}
              <g key={count}>
                {/* Round the whole bundle, from the buckle and back to it. */}
                <path className="sp-tied-bundle-strap" pathLength={1} d={`M${end.toFixed(2)} ${bed + 14}V${bed + 26}q0 3 -3 3H${plot.left}q-3 0 -3 -3V${bed + 2}q0 -3 3 -3H${(end - 3).toFixed(2)}q3 0 3 3V${bed + 14}`} />
                <rect className="sp-tied-bundle-buckle" x={end - 5} y={bed + 8} width={10} height={12} rx={2} />
              </g>
              <line className="sp-tied-bundle-goal" x1={plot.left} x2={plot.left} y1={bed - 14} y2={bed + 34} style={{ translate: `${at - plot.left}px 0` }} />
              <g className="sp-tied-bundle-flag" style={{ translate: `${Math.max(plot.left, Math.min(plot.right - 54, at - 27))}px ${bed - 30}px` }}>
                <rect width={54} height={20} rx={6} />
                <text className="sp-tied-bundle-said" x={27} y={14} textAnchor="middle">
                  {`${goal}%`}
                </text>
              </g>
              <g className="sp-tied-bundle-tag" style={{ translate: `${tag}px ${bed + 28}px` }}>
                <g key={count} className="sp-tied-bundle-swing" style={{ transformOrigin: '64px 0' }}>
                  <path d="M64 0V16" stroke="var(--sp-ink)" strokeWidth={1.500} />
                  <rect className="sp-tied-bundle-card" x={0} y={16} width={128} height={30} rx={6} />
                  <circle cx={64} cy={20} r={2} fill="var(--sp-ink)" />
                  <text className="sp-tied-bundle-note" x={64} y={38} textAnchor="middle">
                    {`${count} ${count === 1 ? things.replace(/s$/, '') : things}: ${share}%`}
                  </text>
                </g>
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
