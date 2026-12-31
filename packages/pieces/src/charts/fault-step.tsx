'use client';

import { useId, useState } from 'react';
import { Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { hash } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-fault-step-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
.sp-fault-step-say{font-size:13px;line-height:1.4;color:var(--sp-quiet);min-height:2.8em}
.sp-fault-step-say b{display:block;font-size:20px;line-height:1.2;color:var(--sp-ink)}
.sp-fault-step .sp-fault-step-button{min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-fault-step-button:active{scale:.95}
.sp-fault-step-half{transition:translate 300ms var(--sp-out)}
.sp-fault-step[data-split] .sp-fault-step-half{transition:translate var(--sp-loose) 190ms}
.sp-fault-step-rock{fill:var(--sp-card)}
.sp-fault-step-band{fill:var(--sp-soft)}
.sp-fault-step-whole{fill:none;stroke:var(--sp-edge);stroke-width:1.5;transition:opacity 120ms 200ms}
.sp-fault-step[data-split] .sp-fault-step-whole{opacity:0;transition:opacity 100ms 180ms}
.sp-fault-step-line{fill:none;stroke:var(--sp-1);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-fault-step-mean{stroke:var(--sp-ink);stroke-width:2;stroke-dasharray:6 4}
.sp-fault-step-crack{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 120ms,opacity 120ms 200ms;opacity:0}
.sp-fault-step[data-split] .sp-fault-step-crack{stroke-dashoffset:0;opacity:1;transition:stroke-dashoffset 190ms cubic-bezier(.6,0,1,.4)}
.sp-fault-step-edge{fill:none;stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round;opacity:0;transition:opacity 200ms}
.sp-fault-step[data-split] .sp-fault-step-edge{opacity:1;transition-delay:190ms}
.sp-fault-step[data-split] .sp-fault-step-shake{animation:sp-fault-step-shake 320ms 200ms linear}
.sp-fault-step-dust{fill:var(--sp-ink);opacity:0}
.sp-fault-step[data-split] .sp-fault-step-dust{animation:sp-fault-step-fall 700ms cubic-bezier(.5,0,.9,.6) both}
.sp-fault-step-throw{opacity:0;transition:opacity 120ms}
.sp-fault-step[data-split] .sp-fault-step-throw{opacity:1;transition:opacity 200ms 480ms}
.sp-fault-step-bracket{fill:none;stroke:var(--sp-ink);stroke-width:2}
.sp-fault-step .sp-fault-step-jump{font-size:13px;font-weight:700;fill:var(--sp-paper)}
@keyframes sp-fault-step-shake{15%{translate:-4px 1px}32%{translate:4px -1px}50%{translate:-3px 0}68%{translate:2px 1px}84%{translate:-1px 0}}
@keyframes sp-fault-step-fall{0%{opacity:0}12%{opacity:1}100%{opacity:0;translate:var(--dx) 70px}}
@media (prefers-reduced-motion:reduce){.sp-fault-step .sp-fault-step-half,.sp-fault-step .sp-fault-step-button{transition:none}.sp-fault-step[data-split] .sp-fault-step-shake,.sp-fault-step[data-split] .sp-fault-step-dust{animation:none}.sp-fault-step .sp-fault-step-crack{transition:none}}
@media (forced-colors:active){.sp-fault-step-rock,.sp-fault-step-band{fill:Canvas}.sp-fault-step .sp-fault-step-jump{fill:CanvasText}}
`;

export interface FaultStepProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One number per step, oldest first. */
  data: readonly { name: string; value: number }[];
  /** Index of the first step after the change. */
  change: number;
  /** What the values count. */
  unit: string;
  /** What changed, such as “new checkout”. */
  event: string;
}

/** How far each half moves aside, more than the crack is jagged, so the two edges never cross. */
const GAP = 6;

const mean = (list: readonly number[]): number => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);

/** A chart that cracks at the date of a change. Both halves slip until their averages meet, and the step left over is the effect. */
export function FaultStep({ data, change, unit, event, height = 280, className, ...props }: FaultStepProps) {
  const [split, setSplit] = useState(false);
  const id = useId();
  const values = data.map(({ value }) => value);
  const before = mean(values.slice(0, change));
  const after = mean(values.slice(change));
  const jump = after - before;
  const [least, most] = extent(values);
  const domain = nice([least - (most - least) * 0.12, most + (most - least) * 0.08], { count: 4 });
  const signed = `${jump >= 0 ? '+' : '−'}${formatNumber(Math.abs(Math.round(jump)))}`;

  const place = (plot: Plot) => {
    // The slabs are cut short enough that both can slip and stay inside the frame.
    const share = Math.abs(jump) / (domain[1] - domain[0]);
    const tall = (plot.bottom - plot.top) / (1 + share);
    const slip = (tall * share) / 2;
    const y = linear(domain, [plot.top + slip + tall, plot.top + slip]);
    const x = linear([0, data.length - 1], [plot.left + 6, plot.right - 6]);
    const move = split ? [Math.sign(jump) * -slip, Math.sign(jump) * slip] : [0, 0];
    return { x, y, move, slip, tall, at: x(change - 0.5) };
  };

  return (
    <>
      <Style name="fault-step">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-fault-step', className)}
        data-split={split || undefined}
        height={height}
        margin={{ left: 34, right: 34, top: 6, bottom: 24 }}
        table={{ columns: ['Day', unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        before={() => (
          <div className="sp-fault-step-head">
            <p className="sp-fault-step-say" role="status">
              <b>{split ? `${signed} ${unit} a day` : `${unit[0]?.toUpperCase()}${unit.slice(1)} per day`}</b>
              {split ? `${formatNumber(Math.round(before))} before the ${event}, ${formatNumber(Math.round(after))} after` : `The ${event} went live on ${data[change]?.name}`}
            </p>
            <button type="button" className="sp-fault-step-button" aria-pressed={split} onClick={() => setSplit(!split)}>
              {split ? 'Close the fault' : 'Split at the change'}
            </button>
          </div>
        )}
        explore={(plot) => {
          const { x, y, move } = place(plot);
          return {
            count: data.length,
            at: (i) => [x(i), y(values[i] ?? 0) + (move[i < change ? 0 : 1] ?? 0)],
            text: (i) => `${data[i]?.name}: ${formatNumber(values[i] ?? 0)} ${unit}`,
          };
        }}
      >
        {(plot) => {
          const { x, y, move, slip, tall, at } = place(plot);
          const top = plot.top + slip;
          const bottom = top + tall;
          const crack: Point[] = Array.from({ length: 10 }, (_, i) => [at + (i % 9 === 0 ? 0 : (hash(i, 3) - 0.5) * 8), top + (tall * i) / 9]);
          const jag = line(crack);
          const ticks = y.ticks(4);
          const strata = y.ticks(10);
          // Each half runs the line on to the crack and a little past it, so the chart is whole until it breaks.
          const [a, b] = [values[change - 1] ?? 0, values[change] ?? 0];
          const past = (share: number): Point => [x(change - 1 + share), y(a + (b - a) * share)];
          const halves = [
            { from: plot.left, to: at, points: [...values.slice(0, change).map((v, i): Point => [x(i), y(v)]), past(0.75)], average: before, shape: `M${plot.left} ${top}L${jag.slice(1)}L${plot.left} ${bottom}Z` },
            { from: at, to: plot.right, points: [past(0.25), ...values.slice(change).map((v, i): Point => [x(i + change), y(v)])], average: after, shape: `${jag}L${plot.right} ${bottom}L${plot.right} ${top}Z` },
          ];
          return (
            <g className="sp-fault-step-shake">
              {halves.map((half, side) => (
                <g key={side} className="sp-fault-step-half" style={{ translate: `${split ? (side ? GAP : -GAP) : 0}px ${move[side]}px` }}>
                  <clipPath id={`${id}${side}`}>
                    <path d={half.shape} />
                  </clipPath>
                  <g clipPath={`url(#${id}${side})`}>
                    <path className="sp-fault-step-rock" d={half.shape} />
                    {/* Layers of rock, so the slip can be seen in the stone itself. */}
                    {strata.map((value, i) =>
                      i % 2 === 0 && i < strata.length - 1 ? <rect key={value} className="sp-fault-step-band" x={plot.left} width={plot.right - plot.left} y={y(strata[i + 1] ?? value)} height={y(value) - y(strata[i + 1] ?? value)} /> : null,
                    )}
                    <path className="sp-fault-step-line" d={line(half.points)} />
                    <line className="sp-fault-step-mean" x1={half.from} x2={half.to} y1={y(half.average)} y2={y(half.average)} />
                  </g>
                  <path className="sp-fault-step-edge" d={half.shape} />
                  <g className="sp-axis" textAnchor={side ? 'start' : 'end'}>
                    {ticks.map((value) => (
                      <text key={value} x={side ? plot.right + 7 : plot.left - 7} y={y(value)} dy="0.32em">
                        {formatNumber(value)}
                      </text>
                    ))}
                  </g>
                </g>
              ))}
              <rect className="sp-fault-step-whole" x={plot.left} y={top} width={plot.right - plot.left} height={tall} />
              <path className="sp-fault-step-crack" d={jag} pathLength={1} />
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} className="sp-fault-step-dust" x={at + (hash(i, 7) - 0.5) * 16} y={top + hash(i, 8) * tall} width={2 + (i % 3)} height={2 + (i % 3)} style={{ animationDelay: `${200 + (i % 5) * 30}ms`, ['--dx' as string]: `${(hash(i, 9) - 0.5) * 50}px` }} />
              ))}
              <g className="sp-fault-step-throw">
                {/* From the top of one slab to the top of the other: the step, drawn to scale. */}
                <path className="sp-fault-step-bracket" d={`M${at + 12} ${top + (move[0] ?? 0)}h10V${top + (move[1] ?? 0)}h-10`} />
                <rect x={at + 28} y={top - 12} width={46} height={24} rx={12} fill="var(--sp-ink)" />
                <text className="sp-fault-step-jump" x={at + 51} y={top + 4.5} textAnchor="middle">
                  {signed}
                </text>
              </g>
              <g className="sp-axis">
                <text x={plot.left} y={plot.bottom + 18}>{data[0]?.name}</text>
                <text x={at} y={plot.bottom + 18} textAnchor="middle" style={{ fontWeight: 700 }}>{data[change]?.name}</text>
                <text x={plot.right} y={plot.bottom + 18} textAnchor="end">{data.at(-1)?.name}</text>
              </g>
            </g>
          );
        }}
      </Chart>
    </>
  );
}
