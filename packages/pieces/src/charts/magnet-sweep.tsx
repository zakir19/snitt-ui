'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-magnet-sweep-head{display:flex;flex-direction:column;margin-bottom:8px}
.sp-magnet-sweep-count{font-size:30px;font-weight:700;line-height:1.1;letter-spacing:-.02em}
.sp-magnet-sweep-say{font-size:13px;color:var(--sp-quiet)}
.sp-magnet-sweep-field{position:absolute;inset-inline:0;top:0;touch-action:none;cursor:grab}
.sp-magnet-sweep-grip{position:absolute;height:44px;margin-top:-48px;border-radius:8px;pointer-events:none}
.sp-magnet-sweep-stem{stroke:var(--sp-edge);stroke-width:1.5;stroke-dasharray:2 3}
.sp-magnet-sweep-thread{fill:none;stroke:var(--sp-ink);stroke-width:1;opacity:.45}
.sp-magnet-sweep-home{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.5}
.sp-magnet-sweep-filing{fill:var(--sp-ink)}
.sp-magnet-sweep-filing[data-caught]{stroke:var(--sp-card);stroke-width:1.5}
.sp-magnet-sweep-reach{stroke:var(--sp-bad);stroke-width:1;opacity:.5}
.sp-magnet-sweep-north{fill:var(--sp-bad)}
.sp-magnet-sweep-south{fill:var(--sp-ink)}
.sp-magnet-sweep .sp-magnet-sweep-pole{font-size:12px;font-weight:800;fill:var(--sp-on-tone)}
.sp-magnet-sweep .sp-magnet-sweep-pole[data-south]{fill:var(--sp-paper)}
.sp-magnet-sweep-shine{stroke:#fff;stroke-width:2;stroke-linecap:round;opacity:.35}
.sp-magnet-sweep-pull{fill:none;stroke:var(--sp-bad);stroke-width:1.5;stroke-linecap:round;opacity:.7;stroke-dasharray:3 5}
@media (forced-colors:active){.sp-magnet-sweep-north,.sp-magnet-sweep-south{fill:Canvas;stroke:CanvasText}}
`;

export interface MagnetSweepProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** One number per day, oldest first. */
  data: readonly { name: string; value: number }[];
  /** What is counted. */
  unit: string;
  /** Where the magnet hangs at first. Above the highest value, when left out. */
  level?: number;
}

/** How far under the magnet its pull reaches, in pixels. Caught values hang inside this gap, clear of the rest. */
const REACH = 22;

/** Daily values under a magnet. Lower it, and every day that reaches it jumps up and hangs there in date order. */
export function MagnetSweep({ data, unit, level, label, height = 300, className, ...props }: MagnetSweepProps) {
  const domain = nice([0, Math.max(1, ...data.map(({ value }) => value)) * 1.3], { count: 4, zero: true });
  const [bar, setBar] = useState(level ?? domain[1] * 0.9);
  const step = domain[1] / 40;
  const caught = data.flatMap(({ value }, i) => (value >= bar ? [i] : []));
  const move = (to: number): void => setBar(Math.max(step, Math.min(domain[1], to)));
  const place = (plot: Plot) => ({ x: linear([-0.5, data.length - 0.5], [plot.left, plot.right]), y: linear(domain, [plot.bottom, plot.top]) });

  const keys = (event: KeyboardEvent): void => {
    const to = { ArrowDown: bar - step, ArrowLeft: bar - step, ArrowUp: bar + step, ArrowRight: bar + step, PageDown: bar - step * 5, PageUp: bar + step * 5, Home: 0, End: domain[1] }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    move(to);
  };

  return (
    <>
      <Style name="magnet-sweep">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-magnet-sweep', className)}
        height={height}
        margin={{ left: 30, right: 6, top: 46, bottom: 24 }}
        table={{ columns: ['Day', unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        before={() => (
          <div className="sp-magnet-sweep-head" role="status">
            <p className="sp-magnet-sweep-count">{`${caught.length} ${caught.length === 1 ? 'day' : 'days'}`}</p>
            <p className="sp-magnet-sweep-say">{`of ${formatNumber(Math.round(bar))} ${unit} or more`}</p>
          </div>
        )}
        overlay={(plot) => {
          const { y } = place(plot);
          const follow = (event: PointerEvent<HTMLElement>): void => {
            const box = event.currentTarget.getBoundingClientRect();
            move(y.invert(((event.clientY - box.top) / (box.height || 1)) * plot.height));
          };
          return (
            <div className="sp-magnet-sweep-field" style={{ height: plot.height }} onPointerMove={follow} onPointerDown={follow}>
              <div
                className="sp-magnet-sweep-grip"
                style={{ insetInlineStart: plot.left, width: plot.right - plot.left, top: y(bar) }}
                role="slider"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label={`Height of the magnet, in ${unit}`}
                aria-valuemin={0}
                aria-valuemax={domain[1]}
                aria-valuenow={Math.round(bar)}
                aria-valuetext={`${Math.round(bar)} ${unit}, ${caught.length} days caught`}
                onKeyDown={keys}
              />
            </div>
          );
        }}
      >
        {(plot) => <Filings plot={plot} data={data} caught={caught} bar={bar} place={place(plot)} />}
      </Chart>
    </>
  );
}

interface FilingsProps {
  plot: Plot;
  data: MagnetSweepProps['data'];
  caught: number[];
  bar: number;
  place: { x: (i: number) => number; y: ReturnType<typeof linear> };
}

function Filings({ plot, data, caught, bar, place: { x, y } }: FilingsProps) {
  const magnet = y(bar);
  // Caught days close ranks along the magnet, in the order they happened.
  const room = (plot.right - plot.left) / Math.max(1, caught.length);
  const gap = Math.min(30, room);
  const first = (plot.left + plot.right) / 2 - (gap * (caught.length - 1)) / 2;
  const goals = data.flatMap(({ value }, i) => {
    const slot = caught.indexOf(i);
    return slot < 0 ? [x(i), y(value)] : [first + slot * gap, magnet - REACH + 10];
  });
  const flat = useTween(goals, { bounce: 0.35, duration: 300 });
  const [shown = magnet] = useTween([magnet], 'press');
  const wide = plot.right - plot.left;
  return (
    <>
      <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
      {data.map(({ name, value }, i) => {
        const home = [x(i), y(value)] as const;
        const at = [flat[i * 2] ?? home[0], flat[i * 2 + 1] ?? home[1]] as const;
        const held = caught.includes(i);
        return (
          <g key={name}>
            <line className="sp-magnet-sweep-stem" x1={home[0]} x2={home[0]} y1={plot.bottom} y2={home[1]} />
            {held && (
              <>
                <circle className="sp-magnet-sweep-home" cx={home[0]} cy={home[1]} r={3} />
                <path className="sp-magnet-sweep-thread" d={`M${home[0]} ${home[1]}Q${home[0]} ${(home[1] + at[1]) / 2} ${at[0]} ${at[1]}`} />
              </>
            )}
            <circle className="sp-magnet-sweep-filing" data-caught={held || undefined} cx={at[0]} cy={at[1]} r={held ? Math.min(8, gap / 2) : Math.min(5, wide / data.length / 2.4)} />
          </g>
        );
      })}
      <line className="sp-magnet-sweep-reach" x1={plot.left} x2={plot.right} y1={shown} y2={shown} />
      <g style={{ translate: `0 ${shown - REACH}px` }}>
        <path className="sp-magnet-sweep-pull" d={Array.from({ length: 9 }, (_, i) => `M${plot.left + (wide * (i + 0.5)) / 9} 3v${REACH - 6}`).join('')} />
        <path className="sp-magnet-sweep-north" d={`M${plot.left + 6} -22H${plot.left + wide / 2}V0H${plot.left + 6}q-6 0 -6 -6v-10q0 -6 6 -6Z`} />
        <path className="sp-magnet-sweep-south" d={`M${plot.left + wide / 2} -22H${plot.right - 6}q6 0 6 6v10q0 6 -6 6H${plot.left + wide / 2}Z`} />
        <line className="sp-magnet-sweep-shine" x1={plot.left + 6} x2={plot.right - 6} y1={-18} y2={-18} />
        {/* The magnet is where the caught numbers are read. Its pole letters show while it is empty. */}
        {caught.length === 0 && (
          <>
            <text className="sp-magnet-sweep-pole" x={plot.left + 14} y={-6}>N</text>
            <text className="sp-magnet-sweep-pole" data-south="" x={plot.right - 14} y={-6} textAnchor="end">S</text>
          </>
        )}
      </g>
      {gap >= 17 &&
        caught.map((i, slot) => (
          <text key={i} className="sp-magnet-sweep-pole" data-south={first + slot * gap > plot.left + wide / 2 || undefined} x={flat[i * 2]} y={(flat[i * 2 + 1] ?? 0) - 12} textAnchor="middle">
            {formatNumber(data[i]?.value ?? 0)}
          </text>
        ))}
      <g className="sp-axis">
        <text x={plot.left} y={plot.bottom + 18}>{data[0]?.name}</text>
        <text x={plot.right} y={plot.bottom + 18} textAnchor="end">{data.at(-1)?.name}</text>
      </g>
    </>
  );
}
