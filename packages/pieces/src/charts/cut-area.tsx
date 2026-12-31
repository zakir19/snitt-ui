'use client';

import { AxisX, AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { area, line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-cut-area-part{transition:translate var(--sp-press)}
.sp-cut-area-fill{fill:var(--sp-1);opacity:.16;transition:opacity 160ms}
.sp-cut-area-line{fill:none;stroke:var(--sp-1);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.sp-cut-area-part[data-later] :is(.sp-cut-area-fill){opacity:.07}
.sp-cut-area-dot{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2}
@media (prefers-reduced-motion:reduce){.sp-cut-area-part{transition:none}}
`;

export interface CutAreaProps extends Omit<ChartProps, 'table' | 'children' | 'explore'> {
  /** One number per step, oldest first. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, for the table and the tooltip, such as “orders”. */
  unit: string;
}

const GAP = 5;

/** An area you can cut. Point at a day and the surface comes apart there: what came before on one side, what came after on the other. */
export function CutArea({ data, unit, className, height = 260, ...props }: CutAreaProps) {
  const values = useTween(data.map(({ value }) => value));
  const domain = nice([0, extent(data.map(({ value }) => value))[1]], { count: 4, zero: true });

  const place = (plot: Plot): Point[] => {
    const x = linear([0, Math.max(1, data.length - 1)], [plot.left, plot.right]);
    const y = linear(domain, [plot.bottom, plot.top]);
    return values.map((value, index) => [x(index), y(value)]);
  };

  return (
    <>
      <Style name="cut-area">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-cut-area', className)}
        height={height}
        margin={{ right: 16, left: 44 }}
        table={{ columns: ['Day', unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        explore={(plot) => ({
          count: data.length,
          at: (index) => place(plot)[index] ?? [0, 0],
          text: (index) => `${data[index]?.name}: ${formatNumber(data[index]?.value ?? 0)} ${unit}`,
          tip: (index) => (
            <>
              <b>{`${formatNumber(data[index]?.value ?? 0)} ${unit}`}</b>
              {data[index]?.name}
            </>
          ),
        })}
      >
        {(plot) => {
          const points = place(plot);
          const cut = plot.active ?? points.length - 1;
          const parts = [
            { points: points.slice(0, cut + 1), move: plot.active === null ? 0 : -GAP / 2 },
            { points: points.slice(cut), move: plot.active === null ? 0 : GAP / 2 },
          ];
          const y = linear(domain, [plot.bottom, plot.top]);
          const at = plot.active === null ? undefined : points[plot.active];
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} ticks={data.map(({ name }, index) => ({ at: points[index]?.[0] ?? 0, label: name }))} />
              {parts.map((part, index) =>
                part.points.length < 2 ? null : (
                  <g key={index} className="sp-cut-area-part" data-later={index === 1 || undefined} style={{ translate: `${part.move}px 0` }}>
                    <path className="sp-cut-area-fill" d={area(part.points, part.points.map(([x]) => [x, plot.bottom]), 'straight')} />
                    <path className="sp-cut-area-line" d={line(part.points)} />
                  </g>
                ),
              )}
              {at && <circle className="sp-cut-area-dot" cx={at[0]} cy={at[1]} r={5} />}
            </>
          );
        }}
      </Chart>
    </>
  );
}
