'use client';

import { useId, useState } from 'react';
import { Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-strata-align-key{display:grid;grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:6px;margin-bottom:6px;direction:initial}
.sp-strata-align-pick{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:0 10px 0 7px;border-radius:9px;border:1.5px solid var(--sp-line);font-size:13px;transition:scale var(--sp-press),border-color 140ms}
.sp-strata-align-pick:active{scale:.95}
.sp-strata-align-pick[aria-pressed=true]{border-color:var(--sp-ink);font-weight:600;background:var(--sp-card)}
.sp-strata-align .sp-strata-align-pick svg{flex:none;width:18px;border-radius:4px}
.sp-strata-align-column{transition:translate var(--sp-settle) calc(var(--i)*55ms)}
.sp-strata-align-column:active{transition-delay:0s}
.sp-strata-align-layer{transition:opacity 220ms}
.sp-strata-align-layer[data-dim]{opacity:.32}
.sp-strata-align-grain{stroke:var(--sp-card);stroke-width:1.5;opacity:.75;fill:none}
.sp-strata-align-shine{fill:#fff;opacity:.16}
.sp-strata-align-level{stroke:var(--sp-ink);stroke-width:2;stroke-dasharray:5 4;transition:translate var(--sp-settle),opacity 200ms}
.sp-strata-align .sp-strata-align-value{font-weight:700;paint-order:stroke;stroke:var(--sp-card);stroke-width:3.5px;stroke-linejoin:round;pointer-events:none}
@media (prefers-reduced-motion:reduce){.sp-strata-align-column,.sp-strata-align-level,.sp-strata-align-pick{transition:none}}
@media (forced-colors:active){.sp-strata-align-layer{stroke:CanvasText;stroke-width:1}}
`;

export interface StrataAlignProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** Names of the layers, the lowest first. Up to four. */
  layers: readonly string[];
  /** One column per entry, with one value per layer. */
  data: readonly { name: string; values: readonly number[] }[];
}

/** Each layer has its own marks, so colour is not the only way to tell them apart. */
const GRAINS = ['M0 4H8', 'M-1 9L9 -1', 'M4 3.9v.2M0 0v.2M8 8v.2', 'M2 0V8'];

/** Stacked columns that behave like drill cores. Press a layer and every column slides until that layer starts on one level line. */
export function StrataAlign({ layers, data, className, height = 300, ...props }: StrataAlignProps) {
  const [level, setLevel] = useState(0);
  const id = useId();
  const below = data.map(({ values }) => values.slice(0, level).reduce((sum, value) => sum + value, 0));
  // Room for any layer to be the level one, so the scale never changes under your eyes.
  const reach = layers.map((_, layer) => {
    const under = data.map(({ values }) => values.slice(0, layer).reduce((sum, value) => sum + value, 0));
    const over = data.map(({ values }) => values.slice(layer).reduce((sum, value) => sum + value, 0));
    return Math.max(...under) + Math.max(...over);
  });
  const room = Math.max(1, ...reach);
  const deepest = Math.max(0, ...below);
  const place = (plot: Plot) => {
    const unit = (plot.bottom - plot.top) / room;
    const step = (plot.right - plot.left) / Math.max(1, data.length);
    const wide = Math.min(46, step * 0.72);
    const x = (column: number): number => plot.left + step * column + (step - wide) / 2;
    return { unit, step, wide, x, line: plot.bottom - deepest * unit, drop: (column: number): number => -(deepest - (below[column] ?? 0)) * unit };
  };
  const paint = (layer: number) => ({ fill: `var(--sp-${layer + 1})` });
  const grain = (layer: number): string => `${id}g${layer}`;

  return (
    <>
      <Style name="strata-align">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-strata-align', className)}
        height={height}
        margin={{ left: 2, right: 2, top: 20, bottom: 26 }}
        table={{ columns: ['Shop', ...layers], rows: data.map(({ name, values }) => [name, ...values.map((value) => formatNumber(value))]) }}
        before={() => (
          <div className="sp-strata-align-key">
            {layers
              .map((name, layer) => (
                <button key={name} type="button" className="sp-strata-align-pick" aria-pressed={level === layer} onClick={() => setLevel(layer)}>
                  <svg width="18" height="18" aria-hidden="true">
                    <rect width="18" height="18" style={paint(layer)} />
                    <rect width="18" height="18" fill={`url(#${grain(layer)})`} />
                  </svg>
                  {name}
                </button>
              ))
              .reverse()}
          </div>
        )}
        explore={(plot) => {
          const { x, wide, unit, line } = place(plot);
          return {
            count: data.length,
            at: (column) => [x(column) + wide / 2, line - (data[column]?.values[level] ?? 0) * unit],
            text: (column) => `${data[column]?.name}: ${layers[level]} ${formatNumber(data[column]?.values[level] ?? 0)} of ${formatNumber(data[column]?.values.reduce((sum, value) => sum + value, 0) ?? 0)}`,
          };
        }}
      >
        {(plot) => {
          const { x, wide, unit, step, line, drop } = place(plot);
          return (
            <>
              <defs>
                {GRAINS.slice(0, layers.length).map((marks, layer) => (
                  <pattern key={marks} id={grain(layer)} width="8" height="8" patternUnits="userSpaceOnUse">
                    <path className="sp-strata-align-grain" d={marks} strokeLinecap="round" />
                  </pattern>
                ))}
              </defs>
              {data.map(({ name, values }, column) => {
                let top = plot.bottom;
                const total = values.reduce((sum, value) => sum + value, 0);
                return (
                  <g key={name} className="sp-strata-align-column" style={{ translate: `0 ${drop(column).toFixed(2)}px`, ...vars({ '--i': column }) }}>
                    <clipPath id={`${id}c${column}`}>
                      <rect x={x(column)} y={plot.bottom - total * unit} width={wide} height={total * unit} rx="7" />
                    </clipPath>
                    <g clipPath={`url(#${id}c${column})`}>
                      {values.map((value, layer) => {
                        top -= value * unit;
                        return (
                          <g key={layer} className="sp-strata-align-layer" data-dim={(level > 0 && layer !== level) || undefined} onClick={() => setLevel(layer)}>
                            <rect x={x(column)} y={top} width={wide} height={value * unit} style={paint(layer)} />
                            <rect x={x(column)} y={top} width={wide} height={value * unit} fill={`url(#${grain(layer)})`} />
                          </g>
                        );
                      })}
                      <rect className="sp-strata-align-shine" x={x(column) + wide * 0.14} y={plot.bottom - total * unit} width={wide * 0.14} height={total * unit} pointerEvents="none" />
                    </g>
                    {/* Written inside the column, so the number travels with its layer. */}
                    <text className="sp-strata-align-value" textAnchor="middle" x={x(column) + wide / 2} y={line - drop(column) - ((values[level] ?? 0) * unit) / 2 + 4}>
                      {formatNumber(values[level] ?? 0)}
                    </text>
                  </g>
                );
              })}
              <line className="sp-strata-align-level" x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} style={{ translate: `0 ${(line - plot.bottom).toFixed(2)}px` }} />
              <g className="sp-axis" textAnchor="middle">
                {data.map(({ name }, column) => (
                  <text key={name} x={plot.left + step * (column + 0.5)} y={plot.bottom + 19}>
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
