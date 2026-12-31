'use client';

import { useId, useState } from 'react';
import { AxisX, Chart, useTween, type ChartProps } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-lock-gates-note{min-height:2.9em;font-size:13px;line-height:1.45;color:var(--sp-quiet);direction:initial;text-wrap:balance}
.sp-lock-gates-wheels{position:relative;height:44px}
.sp-lock-gates-wheel{position:absolute;top:6px;width:34px;height:36px;translate:-50% 0;display:grid;place-items:center;border-radius:10px;transition:scale var(--sp-press),background-color 140ms}
.sp-lock-gates-wheel::before{content:'';position:absolute;inset:-4px -2px}
.sp-lock-gates-wheel:is(:hover,[aria-pressed=true]){background:var(--sp-soft)}
.sp-lock-gates-wheel:active{scale:.9}
.sp-lock-gates-wheel svg{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round}
.sp-lock-gates-knob{fill:var(--sp-ink);stroke:none}
.sp-lock-gates-spokes{transform-origin:14px 14px;transition:rotate var(--sp-move)}
.sp-lock-gates-wheel[aria-pressed=true] .sp-lock-gates-spokes{rotate:150deg}
.sp-lock-gates-rod{stroke:var(--sp-ink);stroke-width:2;stroke-dasharray:3 2}
.sp-lock-gates-water{fill:var(--sp-1);opacity:.3}
.sp-lock-gates-surface{fill:none;stroke:var(--sp-1);stroke-width:3;stroke-linejoin:round}
.sp-lock-gates-jet{fill:none;stroke:var(--sp-1);stroke-width:2.5;stroke-linecap:round}
.sp-lock-gates-stone{fill:var(--sp-ink)}
.sp-lock-gates-gate{translate:0 0;transition:translate 320ms var(--sp-both)}
.sp-lock-gates-gate[data-open]{translate:0 var(--sink);transition:translate 520ms var(--sp-both) 420ms}
.sp-lock-gates .sp-lock-gates-value{font-weight:600}
@media (prefers-reduced-motion:reduce){.sp-lock-gates-wheel,.sp-lock-gates-spokes,.sp-lock-gates-gate,.sp-lock-gates-gate[data-open]{transition:none}}
`;

export interface LockGatesProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One chamber per step, in order. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “orders”. */
  unit: string;
}

/** A canal with one chamber per month. Open a gate and the two levels run together and come to rest at their true average. */
export function LockGates({ data, unit, className, height = 230, ...props }: LockGatesProps) {
  const [open, setOpen] = useState<readonly number[]>([]);
  const clip = useId();

  // Chambers joined by open gates share one level: the mean of what they hold.
  const groups: number[][] = [];
  data.forEach((_, index) => (index && open.includes(index - 1) ? groups.at(-1)?.push(index) : groups.push([index])));
  const groupOf = (index: number): number[] => groups.find((group) => group.includes(index)) ?? [index];
  const mean = (values: readonly number[], group: readonly number[]): number => group.reduce((sum, index) => sum + (values[index] ?? 0), 0) / group.length;
  const targets = data.map((_, index) => mean(data.map(({ value }) => value), groupOf(index)));
  // Every level runs on the same spring, so no water is made or lost on the way.
  const levels = useTween(targets, { bounce: 0, duration: 760 });
  // Room above the fullest chamber for its number. Zero stays on the floor.
  const highest = Math.max(1, ...data.map(({ value }) => value)) * 1.18;
  const say = (value: number): string => formatNumber(Math.round(value));
  const span = (group: readonly number[]): string => (group.length > 1 ? `${data[group[0] ?? 0]?.name} ${group.length > 2 ? 'to' : 'and'} ${data[group.at(-1) ?? 0]?.name}` : `${data[group[0] ?? 0]?.name}`);
  const shared = groups.filter((group) => group.length > 1);

  return (
    <>
      <Style name="lock-gates">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-lock-gates', className)}
        height={height}
        margin={{ left: 6, right: 6, top: 14 }}
        table={{ columns: ['Month', unit], rows: data.map(({ name, value }) => [name, say(value)]) }}
        before={(plot) => {
          const width = (plot.right - plot.left) / Math.max(1, data.length);
          return (
            <>
              <p className="sp-lock-gates-note" role="status">
                {shared.length ? shared.map((group) => `${span(group)}: ${say(mean(data.map(({ value }) => value), group))} ${unit} a month on average.`).join(' ') : `Open a gate to even out the months on both sides of it.`}
              </p>
              <div className="sp-lock-gates-wheels">
                {data.slice(1).map(({ name }, index) => (
                  <button
                    key={name}
                    type="button"
                    className="sp-lock-gates-wheel"
                    style={{ left: plot.left + width * (index + 1) }}
                    aria-label={`Gate between ${data[index]?.name} and ${name}`}
                    aria-pressed={open.includes(index)}
                    onClick={() => setOpen((now) => (now.includes(index) ? now.filter((other) => other !== index) : [...now, index]))}
                  >
                    {/* The wheel on the gate: a turn of it draws the paddle and lets the water through. */}
                    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                      <g className="sp-lock-gates-spokes">
                        <circle cx="14" cy="14" r="9" strokeWidth="3" />
                        <path d="M14 2v24M3.6 8l20.8 12M3.6 20L24.4 8" />
                        {[[14, 2], [24.4, 8], [24.4, 20], [14, 26], [3.6, 20], [3.6, 8]].map(([x, y]) => (
                          <circle key={`${x} ${y}`} className="sp-lock-gates-knob" cx={x} cy={y} r="2" />
                        ))}
                      </g>
                      <circle className="sp-lock-gates-knob" cx="14" cy="14" r="3.5" />
                    </svg>
                  </button>
                ))}
              </div>
            </>
          );
        }}
        explore={(plot) => {
          const width = (plot.right - plot.left) / Math.max(1, data.length);
          const text = (index: number): string => {
            const group = groupOf(index);
            const level = group.length > 1 ? `, level with ${span(group)} at ${say(targets[index] ?? 0)}` : '';
            return `${data[index]?.name}: ${say(data[index]?.value ?? 0)} ${unit}${level}`;
          };
          return { count: data.length, at: (index) => [plot.left + width * (index + 0.5), plot.bottom - ((levels[index] ?? 0) / highest) * (plot.bottom - plot.top)], text };
        }}
      >
        {(plot) => {
          const width = (plot.right - plot.left) / Math.max(1, data.length);
          const y = (value: number): number => plot.bottom - (value / highest) * (plot.bottom - plot.top);
          // Water that still has somewhere to go is rough, and lies flat once it has arrived.
          const surface = (index: number): string => {
            const off = y(levels[index] ?? 0) - y(targets[index] ?? 0);
            const rough = Math.min(4, Math.abs(off) * 0.14);
            const from = plot.left + width * index;
            return Array.from({ length: 13 }, (_, step) => {
              const x = from + (width * step) / 12;
              return `${step ? 'L' : 'M'}${x.toFixed(1)} ${(y(levels[index] ?? 0) + rough * Math.sin(step * 1.6 + off * 0.45)).toFixed(1)}`;
            }).join('');
          };
          const gateTop = plot.top + 6;
          return (
            <>
              <clipPath id={clip}>
                <rect x="0" y="0" width={plot.width} height={plot.bottom} />
              </clipPath>
              {data.map(({ name }, index) => (
                <g key={name}>
                  <path className="sp-lock-gates-water" d={`${surface(index)}V${plot.bottom}H${plot.left + width * index}Z`} />
                  <path className="sp-lock-gates-surface" d={surface(index)} />
                </g>
              ))}
              <g clipPath={`url(#${clip})`}>
                {data.slice(1).map(({ name }, index) => {
                  const x = plot.left + width * (index + 1);
                  const drop = (levels[index] ?? 0) - (levels[index + 1] ?? 0);
                  const flow = open.includes(index) ? Math.min(width * 0.6, (Math.abs(drop) / highest) * 90) : 0;
                  const way = drop > 0 ? 1 : -1;
                  return (
                    <g key={name}>
                      <line className="sp-lock-gates-rod" x1={x} x2={x} y1="0" y2={gateTop - 3} />
                      <g className="sp-lock-gates-gate" data-open={open.includes(index) || undefined} style={{ ['--sink' as string]: `${plot.bottom - gateTop - 5}px` }}>
                        <rect className="sp-lock-gates-stone" x={x - 3.5} y={gateTop} width="7" height={plot.bottom - gateTop} />
                        <rect className="sp-lock-gates-stone" x={x - 7} y={gateTop - 3} width="14" height="6" rx="2" />
                      </g>
                      {flow > 3 &&
                        [0, 1, 2].map((jet) => (
                          <path key={jet} className="sp-lock-gates-jet" d={`M${x + way * 6} ${plot.bottom - 5 - jet * 6}q${way * flow * 0.6} ${jet - 1} ${way * flow * (1 - jet * 0.2)} ${3 + jet}`} />
                        ))}
                    </g>
                  );
                })}
              </g>
              <rect className="sp-lock-gates-stone" x={plot.left - 5} y={plot.top} width="5" height={plot.bottom - plot.top} />
              <rect className="sp-lock-gates-stone" x={plot.right} y={plot.top} width="5" height={plot.bottom - plot.top} />
              <rect className="sp-lock-gates-stone" x={plot.left - 5} y={plot.bottom} width={plot.right - plot.left + 10} height="4" />
              {groups.map((group) => {
                // One number for the pool once it really is one level.
                const together = group.length > 1 && group.every((index) => Math.abs((levels[index] ?? 0) - (targets[index] ?? 0)) < highest * 0.02);
                return (together ? [group] : group.map((index) => [index])).map((part) => (
                  <text key={part.join()} className="sp-lock-gates-value" textAnchor="middle" x={plot.left + width * ((part[0] ?? 0) + part.length / 2)} y={y(mean(levels, part)) - 9}>
                    {say(mean(levels, part))}
                  </text>
                ));
              })}
              <AxisX plot={plot} y={plot.bottom + 21} ticks={data.map(({ name }, index) => ({ at: plot.left + width * (index + 0.5), label: name }))} />
            </>
          );
        }}
      </Chart>
    </>
  );
}
