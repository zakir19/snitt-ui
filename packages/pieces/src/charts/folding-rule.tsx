'use client';

import { useRef, useState } from 'react';
import { Chart, Key, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { formatNumber } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-folding-rule-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin-bottom:8px;direction:initial}
.sp-folding-rule-button{min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-folding-rule-button:active{scale:.96}
.sp-folding-rule-wood{stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-folding-rule-marks{stroke:#fff;stroke-width:1.2;opacity:.6}
.sp-folding-rule-pin{fill:var(--sp-2);stroke:var(--sp-ink);stroke-width:1.5}
.sp-folding-rule-rivet{fill:var(--sp-ink)}
.sp-folding-rule .sp-folding-rule-value{font-weight:700;paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round}
.sp-folding-rule .sp-folding-rule-total{font-weight:700;font-size:13px}
@media (prefers-reduced-motion:reduce){.sp-folding-rule-button{transition:none}}
@media (forced-colors:active){.sp-folding-rule-wood{stroke:CanvasText}}
`;

export interface FoldingRuleProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** Names of the three parts, the bottom one first. */
  parts: readonly [string, string, string];
  /** One stacked bar per entry, with a value for each part. */
  data: readonly { name: string; values: readonly [number, number, number] }[];
}

const ease = (p: number, from: number, to: number): number => {
  const t = Math.max(0, Math.min(1, (p - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** Turns a point around a pivot, clockwise on screen. */
const turn = ([x, y]: [number, number], degrees: number, [px, py]: [number, number]): [number, number] => {
  const a = (degrees * Math.PI) / 180;
  return [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a)];
};

/** Stacked bars jointed like a folding rule. Open it and every part swings round its brass pin and comes down to stand on the same line. */
export function FoldingRule({ parts, data, className, height = 300, ...props }: FoldingRuleProps) {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const now = useRef(0);
  const bar = useRef<HTMLDivElement>(null);
  const wake = useFrame(bar, ({ delta, still }) => {
    const goal = open ? 1 : 0;
    const step = still ? 1 : delta / (open ? 1.25 : 0.8);
    now.current = open ? Math.min(goal, now.current + step) : Math.max(goal, now.current - step);
    setProgress(now.current);
    return now.current !== goal;
  });

  const totals = data.map(({ values }) => values[0] + values[1] + values[2]);
  // Room below zero is never needed once folded down, but a second part longer than the first hangs there for a moment.
  const highest = Math.max(1, ...totals) * 1.06;
  const layout = (plot: Plot) => {
    const step = (plot.right - plot.left) / Math.max(1, data.length);
    const wide = Math.min(30, step / 3.7);
    const unit = (plot.bottom - plot.top) / highest;
    return { step, wide, unit };
  };

  /** Where every part of one bar is, at this moment of the unfolding. */
  const pose = (plot: Plot, column: number) => {
    const { step, wide, unit } = layout(plot);
    // The last rule starts first, so each arm swings out over a neighbour that has already come down.
    const p = Math.max(0, Math.min(1, progress * 1.5 - (data.length - 1 - column) * (0.5 / Math.max(1, data.length - 1))));
    // The end of the rule folds over first, so the arm that then swings out stays short and inside the frame.
    const second = ease(p, 0, 0.4);
    const first = ease(p, 0.22, 0.7);
    const down = ease(p, 0.68, 1);
    const values = data[column]?.values ?? [0, 0, 0];
    const [a, b] = values;
    const x = plot.left + step * (column + 0.5) - wide * 1.5 + wide * (1 - ease(p, 0, 0.7));
    const y = (v: number): number => plot.bottom - v * unit;
    const hinge: [number, number] = [x + wide, y(a)];
    const elbow: [number, number] = [x, y(a + b)];
    const drop = down * (a - b) * unit;
    const bottoms = [0, a, a + b];
    return values.map((value, part) => {
      const inner = part === 2 ? -180 * second : 0;
      const outer = part ? 180 * first : 0;
      const move = (point: [number, number]): [number, number] => {
        const [mx, my] = turn(turn(point, inner, elbow), outer, hinge);
        return [mx, my + (part ? drop : 0)];
      };
      const top = y((bottoms[part] ?? 0) + value);
      return {
        value,
        rect: { x, y: top, width: wide, height: value * unit },
        transform: part ? `translate(0 ${drop.toFixed(2)}) rotate(${outer.toFixed(2)} ${hinge[0]} ${hinge[1]})${part === 2 ? ` rotate(${inner.toFixed(2)} ${elbow[0]} ${elbow[1]})` : ''}` : undefined,
        middle: move([x + wide / 2, top + (value * unit) / 2]),
        // The pin sits on the edge the part turns around.
        pin: part === 1 ? move([x + wide, y(a)]) : part === 2 ? move([x, y(a + b)]) : null,
        unit,
      };
    });
  };

  return (
    <>
      <Style name="folding-rule">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-folding-rule', className)}
        height={height}
        margin={{ left: 4, right: 4, top: 22, bottom: 26 }}
        table={{ columns: ['Shop', ...parts, 'Total'], rows: data.map(({ name, values }, column) => [name, ...values.map((value) => formatNumber(value)), formatNumber(totals[column] ?? 0)]) }}
        before={() => (
          <div className="sp-folding-rule-bar" ref={bar}>
            <Key items={parts.map((name, index) => ({ name, color: `var(--sp-${index + 1})` }))} />
            <button
              type="button"
              className="sp-folding-rule-button"
              onClick={() => {
                setOpen(!open);
                wake();
              }}
            >
              {open ? 'Stack them up' : 'Compare the parts'}
            </button>
          </div>
        )}
        explore={(plot) => ({
          count: data.length,
          at: (column) => [plot.left + layout(plot).step * (column + 0.5), plot.bottom - (totals[column] ?? 0) * layout(plot).unit],
          text: (column) => `${data[column]?.name}: ${parts.map((part, index) => `${part} ${formatNumber(data[column]?.values[index] ?? 0)}`).join(', ')}, ${formatNumber(totals[column] ?? 0)} in all`,
        })}
      >
        {(plot) => {
          const { step } = layout(plot);
          return (
            <>
              <line className="sp-base" x1={plot.left} x2={plot.right} y1={plot.bottom + 1} y2={plot.bottom + 1} />
              {data.map(({ name }, column) => {
                const segments = pose(plot, column);
                return (
                  <g key={name}>
                    {segments.map(({ rect, transform, unit }, part) => (
                      <g key={part} transform={transform}>
                        <rect className="sp-folding-rule-wood" {...rect} rx="3" style={{ fill: `var(--sp-${part + 1})` }} />
                        {/* Graduations like on a real rule: one every ten, so the length can be read off. */}
                        <path
                          className="sp-folding-rule-marks"
                          d={Array.from({ length: Math.floor((rect.height / unit - 1) / 10) }, (_, index) => {
                            const at = rect.y + rect.height - (index + 1) * 10 * unit;
                            return `M${rect.x + 1.5} ${at.toFixed(1)}h${index % 5 === 4 ? rect.width * 0.45 : rect.width * 0.25}`;
                          }).join('')}
                        />
                      </g>
                    ))}
                    {segments.map(({ pin }, part) =>
                      pin ? (
                        <g key={part} transform={`translate(${pin[0].toFixed(2)} ${pin[1].toFixed(2)})`}>
                          <circle className="sp-folding-rule-pin" r="4.5" />
                          <circle className="sp-folding-rule-rivet" r="1.4" />
                        </g>
                      ) : null,
                    )}
                    {segments.map(({ value, middle, rect }, part) =>
                      rect.height >= 20 ? (
                        <text key={part} className="sp-folding-rule-value" textAnchor="middle" x={middle[0]} y={middle[1] + 4}>
                          {formatNumber(value)}
                        </text>
                      ) : null,
                    )}
                    <text className="sp-folding-rule-total" textAnchor="middle" x={plot.left + step * (column + 0.5)} y={plot.bottom - (totals[column] ?? 0) * layout(plot).unit - 8} style={{ opacity: 1 - ease(progress, 0, 0.15) }}>
                      {formatNumber(totals[column] ?? 0)}
                    </text>
                  </g>
                );
              })}
              <g className="sp-axis" textAnchor="middle">
                {data.map(({ name }, column) => (
                  <text key={name} x={plot.left + step * (column + 0.5)} y={plot.bottom + 20}>
                    {name}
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
