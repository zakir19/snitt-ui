'use client';

import { useRef, useState } from 'react';
import { Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear } from '../kit/scale.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-slack-balloons-head{display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin-bottom:6px}
.sp-slack-balloons-say{font-size:13px;line-height:1.4;color:var(--sp-quiet);min-height:2.8em}
.sp-slack-balloons-say b{display:block;font-size:22px;line-height:1.2;color:var(--sp-ink)}
.sp-slack-balloons .sp-slack-balloons-button{min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-slack-balloons-button:active{scale:.95}
.sp-slack-balloons-skin{fill:var(--sp-1)}
.sp-slack-balloons-gloss{fill:none;stroke:#fff;stroke-linecap:round;opacity:.45}
.sp-slack-balloons-knot{fill:var(--sp-1);stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-slack-balloons-print{fill:none;stroke:var(--sp-ink);stroke-width:1.5;stroke-dasharray:4 4;opacity:0;transition:opacity 150ms}
.sp-slack-balloons[data-out] .sp-slack-balloons-print{opacity:.7}
.sp-slack-balloons-air{fill:none;stroke:var(--sp-ink);stroke-width:1.75;stroke-linecap:round;opacity:0}
.sp-slack-balloons-crease{fill:none;stroke:#fff;stroke-width:1.5;stroke-linecap:round;opacity:0;transition:opacity 120ms}
.sp-slack-balloons[data-out] .sp-slack-balloons-crease{opacity:.6;transition:opacity 300ms}
.sp-slack-balloons-floor{stroke:var(--sp-ink);stroke-width:2}
.sp-slack-balloons .sp-slack-balloons-value{font-size:14px;font-weight:700}
.sp-slack-balloons .sp-slack-balloons-was{font-size:12px;fill:var(--sp-quiet);opacity:0;transition:opacity 200ms}
.sp-slack-balloons[data-out] .sp-slack-balloons-was{opacity:1;transition-delay:500ms}
.sp-slack-balloons-sway{transform-box:fill-box;transform-origin:50% 100%}
@media (prefers-reduced-motion:reduce){.sp-slack-balloons-button,.sp-slack-balloons-print{transition:none}}
@media (forced-colors:active){.sp-slack-balloons-skin{fill:Canvas;stroke:CanvasText;stroke-width:2}}
`;

export interface SlackBalloonsProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One figure per year in the money of that year, with the price level of that year. */
  data: readonly { name: string; value: number; prices: number }[];
  /** Written after a number, such as “M kr”. */
  unit: string;
}

/** A balloon standing on its knot: the crown is at the value, widest near the top, drawn in to the neck. */
function skin(x: number, floor: number, tall: number, wide: number): string {
  const r = wide / 2;
  const top = floor - tall;
  const neck = floor - 8;
  const belly = top + r * 1.05;
  // Full almost to the bottom, then drawn in quickly to the knot.
  const side = (d: -1 | 1) => ({ neck: `${x + d * r * 0.2} ${neck - r * 0.08}`, turn: `${x + d * r * 0.86} ${neck - r * 0.55}`, waist: `${x + d * r * 0.88} ${neck - r * 1.35}`, rise: `${x + d * r * 0.93} ${neck - r * 2.1}`, under: `${x + d * r} ${belly + r * 0.7}` });
  const l = side(-1);
  const e = side(1);
  return `M${x} ${neck}C${l.neck} ${l.turn} ${l.waist}C${l.rise} ${l.under} ${x - r} ${belly}C${x - r} ${top + r * 0.4} ${x - r * 0.57} ${top} ${x} ${top}C${x + r * 0.57} ${top} ${x + r} ${top + r * 0.4} ${x + r} ${belly}C${e.under} ${e.rise} ${e.waist}C${e.turn} ${e.neck} ${x} ${neck}Z`;
}

/** Three short streaks on each side of a neck: the air on its way out. */
const puff = (x: number, floor: number): string =>
  [-1, 1].map((side) => `M${x + side * 10} ${floor - 9}h${side * 11}M${x + side * 9} ${floor - 15}l${side * 9} -5M${x + side * 9} ${floor - 3}l${side * 9} 2`).join('');

/** Yearly figures as balloons. Let the air of price rises out and each shrinks to its real size, inside the print of the old one. */
export function SlackBalloons({ data, unit, label, height = 280, className, ...props }: SlackBalloonsProps) {
  const [out, setOut] = useState(false);
  const stage = useRef<SVGGElement>(null);
  const start = data[0]?.prices ?? 1;
  const real = data.map(({ value, prices }) => (value * start) / prices);
  const top = Math.max(1, ...data.map(({ value }) => value)) * 1.04;
  const place = (plot: Plot) => {
    const step = (plot.right - plot.left) / Math.max(1, data.length);
    return { step, wide: Math.min(64, step * 0.86), x: (i: number) => plot.left + step * (i + 0.5), y: linear([0, top], [plot.bottom, plot.top]) };
  };
  const rose = (list: readonly number[]): string => formatNumber((list.at(-1) ?? 0) / (list[0] || 1) - 1, { style: 'percent' });
  const write = (value: number): string => formatNumber(value, { maximumFractionDigits: 1 });

  const toggle = (): void => {
    setOut(!out);
    if (out) return;
    stage.current?.querySelectorAll('[data-balloon]').forEach((balloon, i) => {
      if (!i) return;
      // The knot lets go: the balloon thrashes and squirms while it empties.
      animate(balloon, { rotate: ['0deg', '-4deg', '3.5deg', '-2.5deg', '1.5deg', '-.5deg', '0deg'], scale: ['1 1', '1.07 .98', '.92 1.01', '1.05 .99', '.96 1', '1.01 1', '1 1'] }, { duration: 820, delay: i * 90 });
      animate(balloon.parentElement?.querySelector('[data-air]'), { opacity: [0, 1, 0, 1, 0], scale: ['.7', '1', '.9', '1.15', '1.3'] }, { duration: 700, delay: i * 90 });
    });
  };

  return (
    <>
      <Style name="slack-balloons">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-slack-balloons', className)}
        data-out={out || undefined}
        height={height}
        margin={{ left: 2, right: 2, top: 22, bottom: 26 }}
        table={{ columns: ['Year', `As reported, ${unit}`, `In ${data[0]?.name} money, ${unit}`], rows: data.map(({ name, value }, i) => [name, write(value), write(real[i] ?? 0)]) }}
        before={() => (
          <div className="sp-slack-balloons-head">
            <p className="sp-slack-balloons-say" role="status">
              <b>{out ? `${rose(real)} real growth` : `${rose(data.map(({ value }) => value))} growth`}</b>
              {out ? `The rest was higher prices. All years in ${data[0]?.name} money.` : `${data[0]?.name} to ${data.at(-1)?.name}, as reported`}
            </p>
            <button type="button" className="sp-slack-balloons-button" aria-pressed={out} onClick={toggle}>
              {out ? 'Pump prices back in' : 'Let out the price rises'}
            </button>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          return {
            count: data.length,
            at: (i) => [x(i), y((out ? real[i] : data[i]?.value) ?? 0)],
            text: (i) => `${data[i]?.name}: reported ${write(data[i]?.value ?? 0)} ${unit}, real ${write(real[i] ?? 0)} ${unit}`,
          };
        }}
      >
        {(plot) => {
          const { x, y, wide } = place(plot);
          return (
            <g ref={stage}>
              {data.map(({ name, value }, i) => (
                <g key={name}>
                  <Balloon x={x(i)} floor={plot.bottom} full={plot.bottom - y(value)} tall={plot.bottom - y(out ? (real[i] ?? 0) : value)} wide={wide} order={i} />
                  <path className="sp-slack-balloons-print" d={skin(x(i), plot.bottom, plot.bottom - y(value), wide + 5)} />
                  <path className="sp-slack-balloons-air" data-air="" style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }} d={puff(x(i), plot.bottom)} />
                  <text className="sp-slack-balloons-was" x={x(i)} y={y(value) - 7} textAnchor="middle">
                    {i ? write(value) : ''}
                  </text>
                  <text className="sp-axis" x={x(i)} y={plot.bottom + 21} textAnchor="middle">
                    {name}
                  </text>
                </g>
              ))}
              <line className="sp-slack-balloons-floor" x1={plot.left} x2={plot.right} y1={plot.bottom + 3} y2={plot.bottom + 3} />
              {data.map(({ name, value }, i) => (
                <Figure key={name} x={x(i)} floor={plot.bottom} value={out ? (real[i] ?? 0) : value} y={y} write={write} />
              ))}
            </g>
          );
        }}
      </Chart>
    </>
  );
}

/** Air leaves one balloon after another, so each has its own pace. */
function Balloon({ x, floor, full, tall, wide, order }: { x: number; floor: number; full: number; tall: number; wide: number; order: number }) {
  const [now = tall] = useTween([tall], { bounce: 0, duration: 520 + order * 130 });
  // A balloon that has lost air is narrower too, and its skin creases above the knot.
  const slim = wide * (0.8 + 0.2 * Math.min(1, now / (full || 1)) ** 3);
  const r = slim / 2;
  const top = floor - now;
  return (
    <g className="sp-slack-balloons-sway" data-balloon="">
      <path className="sp-slack-balloons-skin" d={skin(x, floor, now, slim)} />
      <path className="sp-slack-balloons-gloss" strokeWidth={slim * 0.09} d={`M${x - r * 0.7} ${top + r * 1.15}C${x - r * 0.7} ${top + r * 0.6} ${x - r * 0.42} ${top + r * 0.3} ${x - r * 0.08} ${top + r * 0.24}`} />
      {order > 0 && <path className="sp-slack-balloons-crease" style={{ transitionDelay: `${350 + order * 120}ms` }} d={`M${x - 8} ${floor - 26}q5 4 4 11M${x + 9} ${floor - 30}q-6 5 -4 12M${x + 1} ${floor - 36}q3 6 0 12`} />}
      <path className="sp-slack-balloons-knot" d={`M${x} ${floor - 9}l-6 8q6 -2.5 12 0Z`} />
    </g>
  );
}

function Figure({ x, floor, value, y, write }: { x: number; floor: number; value: number; y: (value: number) => number; write: (value: number) => string }) {
  const [now = value] = useTween([value], { bounce: 0, duration: 700 });
  return (
    <text className="sp-slack-balloons-value" x={x} y={Math.min(floor - 30, y(now) + 34)} textAnchor="middle" style={{ fill: '#fff' }}>
      {write(now)}
    </text>
  );
}
