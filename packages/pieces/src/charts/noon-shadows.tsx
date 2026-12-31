'use client';

import { useState } from 'react';
import { Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - the sun rises on the left and the chart is always drawn left to right
const css = `
.sp-noon-shadows-sky{position:relative;height:74px;direction:ltr}
.sp-noon-shadows-sky svg{position:absolute;inset:0;width:100%;height:100%}
.sp-noon-shadows-arc{fill:none;stroke:var(--sp-edge);stroke-width:1.5;stroke-dasharray:2 5;stroke-linecap:round}
.sp-noon-shadows-sun{position:absolute;top:0;left:0;width:30px;height:30px;margin:-15px;border-radius:50%;background:var(--sp-2);box-shadow:0 0 0 6px color-mix(in oklab,var(--sp-2) 25%,transparent);pointer-events:none;border:2px solid var(--sp-ink);transition:scale var(--sp-press)}
.sp-noon-shadows-sky:has(input:active) .sp-noon-shadows-sun{scale:1.18}
.sp-noon-shadows-sky:has(input:focus-visible) .sp-noon-shadows-sun{outline:2px solid var(--sp-ring);outline-offset:8px}
.sp-noon-shadows-sky input{position:absolute;top:0;height:100%;opacity:0;appearance:none;touch-action:none;cursor:grab}
.sp-noon-shadows-sky input::-webkit-slider-thumb{appearance:none;width:44px;height:74px}
.sp-noon-shadows-sky input::-moz-range-thumb{width:44px;height:74px;border:0}
.sp-noon-shadows-sky input:active{cursor:grabbing}
.sp-noon-shadows-time{position:absolute;inset-inline-end:0;top:14px;width:42%;font-size:13px;line-height:1.4;color:var(--sp-quiet);text-align:end}
.sp-noon-shadows-time b{display:block;color:var(--sp-ink);font-size:14px}
.sp-noon-shadows-floor{fill:var(--sp-soft);opacity:.6}
.sp-noon-shadows-shade{fill:var(--sp-edge)}
.sp-noon-shadows-bar{fill:var(--sp-1)}
.sp-noon-shadows .sp-noon-shadows-value{font-weight:600}
@media (prefers-reduced-motion:reduce){.sp-noon-shadows-sun{transition:none}}
@media (forced-colors:active){.sp-noon-shadows-sun{forced-color-adjust:none}.sp-noon-shadows-bar{fill:CanvasText}.sp-noon-shadows-shade{fill:GrayText}}
`;

export interface NoonShadowsProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One bar per entry: its value now, and in the period before. */
  data: readonly { name: string; value: number; previous: number }[];
  /** Name of the period the bars show, such as “2026”. */
  now: string;
  /** Name of the period the shadows show. */
  then: string;
  /** Written before every value, such as “€”. */
  unit?: string;
}

/** Bars that cast last year on the floor as their shadow. Bring the sun to noon and each shadow stands up beside its bar. */
export function NoonShadows({ data, now, then, unit = '', className, height = 270, ...props }: NoonShadowsProps) {
  const [sun, setSun] = useState(0);
  const [noon = 0] = useTween([sun / 100], { bounce: 0, duration: 260 });
  const highest = Math.max(1, ...data.flatMap(({ value, previous }) => [value, previous]));
  const say = (value: number): string => unit + formatNumber(value);
  const change = (value: number, previous: number): string => `${value >= previous ? '+' : '−'}${formatNumber(Math.abs(value / (previous || 1) - 1), { style: 'percent' })}`;
  const layout = (plot: Plot) => {
    const step = (plot.right - plot.left) / Math.max(1, data.length);
    const wide = Math.min(30, step * 0.38);
    const tall = (value: number): number => (value / highest) * (plot.bottom - plot.top);
    // The bar stands in the middle and steps aside as the shadow comes up.
    const left = (index: number): number => plot.left + step * (index + 0.5) - wide / 2 - noon * (wide / 2 + 1);
    return { step, wide, tall, left };
  };

  return (
    <>
      <Style name="noon-shadows">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-noon-shadows', className)}
        height={height}
        margin={{ left: 2, right: 20, top: 22, bottom: 88 }}
        table={{ columns: ['Department', now, then, 'Change'], rows: data.map(({ name, value, previous }) => [name, say(value), say(previous), change(value, previous)]) }}
        before={() => {
          // The sun climbs a quarter of an arc, from low on the left to overhead.
          const share = noon;
          const x = `calc(18px + (50% - 18px) * ${share.toFixed(4)})`;
          return (
            <div className="sp-noon-shadows-sky">
              <svg aria-hidden="true" viewBox="0 0 100 74" preserveAspectRatio="none">
                <path className="sp-noon-shadows-arc" vectorEffect="non-scaling-stroke" d="M6 56C14 30 32 18 50 18" />
              </svg>
              <span className="sp-noon-shadows-sun" style={{ left: x, top: 18 + 38 * (1 - share) ** 2 }} />
              <input type="range" data-grab="" min={0} max={100} value={sun} aria-label="Height of the sun" aria-valuetext={sun > 95 ? `Noon: ${then} stands beside ${now}` : sun < 5 ? `Morning: ${then} lies on the floor` : `${sun} percent of the way to noon`} style={{ left: -4, width: 'calc(50% + 26px)' }} onChange={(event) => setSun(Number(event.target.value))} />
              <p className="sp-noon-shadows-time">
                <b>{`Bars: ${now}`}</b>
                {sun > 95 ? `Standing: ${then}` : `Shadows: ${then}`}
              </p>
            </div>
          );
        }}
        explore={(plot) => {
          const { wide, tall, left } = layout(plot);
          return {
            count: data.length,
            at: (index) => [left(index) + wide / 2, plot.bottom - tall(data[index]?.value ?? 0)],
            text: (index) => {
              const { name = '', value = 0, previous = 0 } = data[index] ?? {};
              return `${name}: ${say(value)} in ${now}, ${say(previous)} in ${then}, ${change(value, previous)}`;
            },
            tip: (index) => {
              const { name = '', value = 0, previous = 0 } = data[index] ?? {};
              return (
                <>
                  <b>{`${name} ${change(value, previous)}`}</b>
                  {`${say(value)} now, ${say(previous)} in ${then}`}
                </>
              );
            },
          };
        }}
      >
        {(plot) => {
          const { wide, tall, left } = layout(plot);
          return (
            <>
              <rect className="sp-noon-shadows-floor" x={plot.left} y={plot.bottom} width={plot.width - plot.left} height={62} rx="3" />
              {data.map(({ name, previous }, index) => {
                const foot = left(index) + noon * (wide + 2);
                const long = tall(previous);
                // Towards noon the shadow on the floor draws in under its bar, and what it measured stands up.
                const run = long * 0.5 * (1 - noon);
                return (
                  <g key={name}>
                    <path className="sp-noon-shadows-shade" style={{ opacity: 0.75 * (1 - noon) }} d={`M${foot} ${plot.bottom}l${run} ${Math.min(58, run * 0.62)}h${wide}l${-run} ${-Math.min(58, run * 0.62)}Z`} />
                    <rect className="sp-noon-shadows-shade" x={foot} y={plot.bottom - long * noon} width={wide} height={long * noon} />
                  </g>
                );
              })}
              <line className="sp-base" x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} />
              {data.map(({ name, value }, index) => (
                <g key={name}>
                  <rect className="sp-noon-shadows-bar" x={left(index)} y={plot.bottom - tall(value)} width={wide} height={tall(value)} />
                  <text className="sp-noon-shadows-value" textAnchor="middle" x={left(index) + wide / 2} y={plot.bottom - tall(value) - 7}>
                    {say(value)}
                  </text>
                </g>
              ))}
              {/* At noon the floor is free, and last year's numbers are written where its shadows lay. */}
              <g className="sp-axis" textAnchor="middle" style={{ opacity: Math.max(0, noon * 3 - 2) }}>
                {data.map(({ name, previous }, index) => (
                  <text key={name} x={left(index) + wide * 1.5 + 2} y={plot.bottom + 17}>
                    {say(previous)}
                  </text>
                ))}
              </g>
              <g className="sp-axis" textAnchor="middle">
                {data.map(({ name }, index) => (
                  <text key={name} x={plot.left + (layout(plot).step * (index + 0.5))} y={plot.bottom + 80}>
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
