'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, useTween, type Plot } from '../kit/chart.tsx';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart over time runs left to right, so its sides are sides
const css = `
.sp-braided-bump-read{min-height:42px;font-size:13px;line-height:1.45;color:var(--sp-quiet);text-wrap:balance}
.sp-braided-bump-read b{color:var(--sp-ink)}
.sp-braided-bump-casing{fill:none;stroke:var(--sp-card);stroke-width:14}
.sp-braided-bump-cord{fill:none;stroke:var(--c);stroke-width:9;stroke-linecap:round;transition:opacity 200ms}
.sp-braided-bump-twist{fill:none;stroke:var(--sp-card);stroke-width:7;stroke-dasharray:1.3 6;opacity:.4}
.sp-braided-bump-ghost{fill:none;stroke:var(--sp-edge);stroke-width:1.500;stroke-dasharray:3 5}
.sp-braided-bump[data-pulled] .sp-braided-bump-cord:not([data-mine]){opacity:.4}
.sp-braided-bump-bed{fill:var(--sp-card)}
.sp-braided-bump-knot{fill:var(--sp-card);stroke:var(--c);stroke-width:3}
.sp-braided-bump .sp-braided-bump-place{font-size:12px;font-weight:700}
.sp-braided-bump-bead{animation:sp-braided-bump-bead var(--sp-pop) calc(380ms + var(--i)*45ms) both;transform-box:fill-box;transform-origin:center}
.sp-braided-bump-taut{animation:sp-braided-bump-twang 420ms 520ms linear}
.sp-braided-bump-name{position:absolute;right:0;display:flex;align-items:center;gap:7px;height:30px;padding:0 6px;border-radius:8px;font-size:12px;font-weight:600;text-align:left;line-height:1.15;transition:background-color 140ms,scale var(--sp-press)}
.sp-braided-bump-name:hover{background:var(--sp-soft)}
.sp-braided-bump-name:active{scale:.96}
.sp-braided-bump-name[aria-pressed=true]{background:var(--sp-ink);color:var(--sp-paper)}
.sp-braided-bump-name i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--c)}
@keyframes sp-braided-bump-bead{from{scale:0}}
@keyframes sp-braided-bump-twang{15%{translate:0 -4px}35%{translate:0 3px}55%{translate:0 -2px}75%{translate:0 1px}}
@media (prefers-reduced-motion:reduce){.sp-braided-bump-taut,.sp-braided-bump-bead{animation:none}.sp-braided-bump-name{transition:none}}
@media (forced-colors:active){.sp-braided-bump-cord{stroke:CanvasText}.sp-braided-bump-cord[data-mine]{stroke:Highlight}.sp-braided-bump-name i{forced-color-adjust:none}}
`;

export interface BraidedBumpProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** The names of the steps, oldest first. */
  steps: readonly string[];
  /** One entry per thing ranked: its place at every step, 1 is first. */
  series: readonly { name: string; ranks: readonly number[] }[];
  /** Height of the braid and the lane under it, in pixels. */
  height?: number;
}

const LANE = 62;

const ordinal = (n: number): string => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`;

/** Ranks as cords that cross over and under, the one overtaking always on top. Pull one and it comes out of the braid, tight and straight. */
export function BraidedBump({ label, steps, series, className, height = 300, ...props }: BraidedBumpProps) {
  const [pulled, setPulled] = useState<number | null>(null);
  const pull = useTween(series.map((_, index) => (pulled === index ? 1 : 0)), { bounce: 0, duration: 620 });
  const toggle = (index: number): void => {
    setPulled(pulled === index ? null : index);
  };
  const months = steps.length;
  const chosen = pulled === null ? undefined : series[pulled];

  const layout = (plot: Plot) => {
    const x = (step: number): number => plot.left + ((plot.right - plot.left) * step) / Math.max(1, months - 1);
    const braid = plot.bottom - LANE - plot.top;
    const y = (rank: number): number => plot.top + (braid * (rank - 1)) / Math.max(1, series.length - 1);
    const lane = plot.bottom - 4;
    // The end that is pulled leaves first and the rest follows, one step after another.
    const at = (cord: number, step: number): number => {
      const t = Math.max(0, Math.min(1, (pull[cord] ?? 0) * 1.6 - ((months - 1 - step) / Math.max(1, months - 1)) * 0.6));
      const from = y(series[cord]?.ranks[step] ?? 1);
      return from + (lane - from) * t;
    };
    return { x, y, at, lane };
  };
  const curve = (x0: number, y0: number, x1: number, y1: number): string => {
    const middle = ((x0 + x1) / 2).toFixed(2);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}C${middle} ${y0.toFixed(2)} ${middle} ${y1.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };

  return (
    <>
      <Style name="braided-bump">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-braided-bump', className)}
        data-pulled={pulled === null ? undefined : ''}
        height={height}
        margin={{ left: 12, right: 108, top: 16, bottom: 10 }}
        table={{ columns: ['Name', ...steps], rows: series.map(({ name, ranks }) => [name, ...ranks]) }}
        before={() => (
          <p className="sp-braided-bump-read" role="status">
            {chosen ? (
              <>
                <b>{chosen.name}</b>
                {` went from ${ordinal(chosen.ranks[0] ?? 0)} in ${steps[0]} to ${ordinal(chosen.ranks[months - 1] ?? 0)} in ${steps[months - 1]}.`}
              </>
            ) : (
              'Best seller on top. Pull a name to draw its cord out of the braid.'
            )}
          </p>
        )}
        explore={(plot) => {
          const { x, y } = layout(plot);
          const order = (step: number): string => [...series].sort((a, b) => (a.ranks[step] ?? 0) - (b.ranks[step] ?? 0)).map(({ name }, index) => `${index + 1} ${name}`).join(', ');
          return { count: months, at: (step) => [x(step), y(1)], text: (step) => `${steps[step]}: ${order(step)}` };
        }}
        overlay={(plot) => {
          const { at } = layout(plot);
          return series.map(({ name }, index) => (
            <button
              key={name}
              type="button"
              className="sp-braided-bump-name"
              aria-pressed={pulled === index}
              style={{ top: at(index, months - 1) - 15, width: 98, ...vars({ '--c': `var(--sp-${index + 1})` }) }}
              onClick={() => toggle(index)}
            >
              <i />
              {name}
            </button>
          ));
        }}
      >
        {(plot) => {
          const { x, y, at, lane } = layout(plot);
          const stretch = (cord: number, step: number): string => curve(x(step), at(cord, step), x(step + 1), at(cord, step + 1));
          const gain = (cord: number, step: number): number => (series[cord]?.ranks[step] ?? 0) - (series[cord]?.ranks[step + 1] ?? 0);
          // Drawn stretch by stretch: whoever moves up goes last, so lies on top. A cord that is out lies above all.
          const piece = (cord: number, step: number) => (
            <g key={`${step} ${cord}`} style={vars({ '--c': `var(--sp-${cord + 1})` })}>
              <path className="sp-braided-bump-casing" d={stretch(cord, step)} />
              <path className="sp-braided-bump-cord" data-mine={pulled === cord || undefined} d={stretch(cord, step)} />
              <path className="sp-braided-bump-twist" d={stretch(cord, step)} />
            </g>
          );
          const out = (cord: number): boolean => (pull[cord] ?? 0) > 0.001;
          return (
            <>
              <rect className="sp-braided-bump-bed" x={plot.left - 10} y={y(1) - 16} width={plot.right - plot.left + 20} height={y(series.length) - y(1) + 32} rx={14} />
              <g className="sp-axis" textAnchor="middle">
                {steps.map((step, index) => (
                  <text key={step} x={x(index)} y={y(series.length) + 36}>
                    {step}
                  </text>
                ))}
              </g>
              {series.map(({ name, ranks }, cord) =>
                out(cord) ? <path key={name} className="sp-braided-bump-ghost" d={ranks.slice(1).map((rank, step) => curve(x(step), y(ranks[step] ?? 1), x(step + 1), y(rank))).join('')} /> : null,
              )}
              {Array.from({ length: months - 1 }, (_, step) =>
                series
                  .map((_, cord) => cord)
                  .filter((cord) => !out(cord))
                  .sort((a, b) => gain(a, step) - gain(b, step))
                  .map((cord) => piece(cord, step)),
              )}
              {series.map(({ name, ranks }, cord) =>
                out(cord) ? (
                  <g key={name} className={pulled === cord ? 'sp-braided-bump-taut' : undefined}>
                    {Array.from({ length: months - 1 }, (_, step) => piece(cord, step))}
                    {pulled === cord &&
                      ranks.map((rank, step) => (
                        <g key={step} className="sp-braided-bump-bead" style={vars({ '--i': months - 1 - step, '--c': `var(--sp-${cord + 1})` })}>
                          <circle className="sp-braided-bump-knot" cx={x(step)} cy={lane} r={10} />
                          <text className="sp-braided-bump-place" x={x(step)} y={lane} dy="0.35em" textAnchor="middle">
                            {rank}
                          </text>
                        </g>
                      ))}
                  </g>
                ) : null,
              )}
            </>
          );
        }}
      </Chart>
    </>
  );
}
