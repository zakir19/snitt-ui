'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, Key, useTween, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { line } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-glass-plates-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
.sp-glass-plates-top b{font-size:15px;line-height:1.3}
.sp-glass-plates-fan{flex:none;min-height:36px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-glass-plates-fan:active{scale:.95}
.sp-glass-plates-pane{fill:var(--sp-card);fill-opacity:var(--clear);stroke:var(--sp-edge);stroke-width:1}
.sp-glass-plates-shine{fill:none;stroke:var(--sp-card);stroke-width:2;stroke-linecap:round}
.sp-glass-plates-line{fill:none;stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-chart .sp-glass-plates-year{font-weight:700}
.sp-glass-plates .sp-key{margin-top:6px}
@media (prefers-reduced-motion:reduce){.sp-glass-plates-fan{transition:none}}
@media (forced-colors:active){.sp-glass-plates-line{stroke:CanvasText}.sp-glass-plates-pane{fill-opacity:0}}
`;

export interface GlassPlatesProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the lines show, in words. */
  label: string;
  /** One plate per year, oldest first, four at most. */
  years: readonly { name: string; values: readonly number[] }[];
  /** A name for each step along the plates, such as the months. */
  steps: readonly string[];
}

/** A plate is tall while they lie together and short once each has its own place. */
const STACKED = 296;
const FANNED = 80;
const GAP = 6;
/** How far each plate peeks out behind the next, up and to the side. */
const PEEK = 8;
const SLIDE = 9;
/** Four fanned plates, and the months under the front one. */
const HEIGHT = FANNED * 4 + GAP * 3 + 20;

/** Years drawn on plates of glass that lie on top of each other. Tilt the stack and they fan apart, each on a baseline of its own. */
export function GlassPlates({ label, years, steps, className, onPointerMove, onPointerLeave, ...props }: GlassPlatesProps) {
  const [tilt, setTilt] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [fan = 0] = useTween([tilt ?? (open ? 1 : 0)], { bounce: 0.12, duration: 420 });
  const last = years.length - 1;
  const max = nice([0, Math.max(1, ...years.flatMap((year) => [...year.values]))], { count: 2, zero: true })[1];

  /** A year keeps its colour. The newest has the first one. */
  const colour = (index: number): string => `var(--sp-${last - index + 1})`;

  /** The corner and size of one plate. The newest is in front, older ones slide up and away behind it. */
  const plate = (plot: Plot, index: number) => {
    const back = last - index;
    const wide = plot.width - last * SLIDE - 1;
    const x = 0.5 + back * SLIDE;
    const tall = STACKED + (FANNED - STACKED) * fan;
    const together = (HEIGHT - 20 - STACKED) / 2 + (last / 2 - back) * PEEK;
    const apart = (HEIGHT - 20 - (FANNED * years.length + GAP * last)) / 2 + index * (FANNED + GAP);
    const y = together + (apart - together) * fan;
    const across = linear([0, Math.max(1, steps.length - 1)], [x + 14, x + wide - 14]);
    const up = linear([0, max], [y + tall - 8, y + 30]);
    return { x, y, wide, tall, across, up };
  };

  return (
    <>
      <Style name="glass-plates">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-glass-plates', className)}
        height={HEIGHT}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        initialWidth={320}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          const box = event.currentTarget.getBoundingClientRect();
          // A finger scrolls the page. It has the button instead.
          if (event.pointerType !== 'touch') setTilt(Math.max(0, Math.min(1, ((event.clientX - box.left) / (box.width || 1)) * 2.4 - 0.55)));
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          setTilt(null);
        }}
        table={{ columns: ['Step', ...years.map((year) => year.name)], rows: steps.map((step, at) => [step, ...years.map((year) => year.values[at] ?? '')]) }}
        explore={(plot) => ({
          count: steps.length,
          at: (at) => [plate(plot, last).across(at), plate(plot, last).up(years[last]?.values[at] ?? 0)],
          text: (at) => `${steps[at]}: ${years.map((year) => `${year.name} ${formatNumber(year.values[at] ?? 0)}`).join(', ')}`,
          // Every plate writes its own number, so no box has to cover them.
          tip: () => null,
        })}
        before={() => (
          <>
            <div className="sp-glass-plates-top">
              <b>{label}</b>
              <button type="button" className="sp-glass-plates-fan" aria-pressed={open} onClick={() => setOpen(!open)}>
                {open ? 'Stack' : 'Fan out'}
              </button>
            </div>
            <Key items={years.map((year, index) => ({ name: year.name, color: colour(index) }))} />
          </>
        )}
      >
        {(plot) =>
          years.map((year, index) => {
            const { x, y, wide, tall, across, up } = plate(plot, index);
            const looked = plot.active;
            const color = colour(index);
            // What is written on a plate shows once it has moved clear of the others.
            const clear = index === last ? 1 : Math.max(0, Math.min(1, (fan - 0.78) * 5));
            const end = year.values.length - 1;
            return (
              <g key={year.name} style={{ ['--clear' as string]: 0.32 + fan * 0.6 }}>
                <rect className="sp-glass-plates-pane" x={x} y={y} width={wide} height={tall} rx="8" />
                <path className="sp-glass-plates-shine" d={`M${x + 4} ${y + 20}V${y + 9}q0 -5 5 -5h34`} />
                <g opacity={clear}>
                  <line className="sp-grid" x1={x + 8} x2={x + wide - 8} y1={up(max)} y2={up(max)} />
                  <g className="sp-axis">
                    <text x={x + wide - 10} y={up(max) - 5} textAnchor="end">
                      {formatNumber(max)}
                    </text>
                  </g>
                </g>
                {looked !== null && (
                  <g opacity={clear}>
                    <line className="sp-base" x1={across(looked)} x2={across(looked)} y1={up(0)} y2={up(max)} />
                    <circle cx={across(looked)} cy={up(year.values[looked] ?? 0)} r="4.500" fill={color} stroke="var(--sp-card)" strokeWidth="2" />
                    <text className="sp-glass-plates-year" x={x + wide / 2 + 14} y={y + 19}>
                      {`${steps[looked]} ${formatNumber(year.values[looked] ?? 0)}`}
                    </text>
                  </g>
                )}
                <line className="sp-base" x1={x + 8} x2={x + wide - 8} y1={up(0)} y2={up(0)} />
                <path className="sp-glass-plates-line" style={{ stroke: color }} d={line(year.values.map((value, at) => [across(at), up(value)]))} />
                <circle cx={across(end)} cy={up(year.values[end] ?? 0)} r="3.500" fill={color} />
                <text className="sp-glass-plates-year" x={x + 14} y={y + 19} opacity={clear}>
                  {year.name}
                </text>
                {index === last && (
                  <g className="sp-axis" textAnchor="middle">
                    {steps.map((step, at) => (at % 2 ? null : (
                      <text key={step} x={across(at)} y={y + tall + 15}>
                        {step}
                      </text>
                    )))}
                  </g>
                )}
              </g>
            );
          })
        }
      </Chart>
    </>
  );
}
