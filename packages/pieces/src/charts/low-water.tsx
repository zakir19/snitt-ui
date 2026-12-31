'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisX, AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-low-water-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin-bottom:10px;direction:initial}
.sp-low-water-head b{font-size:40px;line-height:1;letter-spacing:-.03em}
.sp-low-water-head span{color:var(--sp-quiet);font-size:13px}
.sp-low-water-land{fill:var(--sp-ink)}
.sp-low-water-sea{fill:var(--sp-tone-soft);opacity:.88}
.sp-low-water-surface{fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round}
.sp-low-water .sp-low-water-run{font-weight:700;font-size:13px;paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round;transform-box:fill-box;transform-origin:50% 100%;animation:sp-low-water-rise var(--sp-pop) both}
.sp-low-water-shore{stroke:var(--sp-ink);stroke-width:5;stroke-linecap:round}
@keyframes sp-low-water-rise{from{translate:0 8px;scale:.6;opacity:0}}
.sp-low-water-grab{position:absolute;inset-inline:0;height:36px;margin-top:-18px;touch-action:none;cursor:ns-resize;border-radius:8px}
.sp-low-water-tab{position:absolute;right:0;top:6px;display:flex;align-items:center;gap:6px;height:24px;padding:0 8px;border-radius:12px;background:var(--sp-tone);color:var(--sp-on-tone);font-size:12px;font-weight:700;box-shadow:0 0 0 2px var(--sp-card);transition:scale var(--sp-press)}
.sp-low-water-tab i{width:8px;height:8px;border-block:2px solid;opacity:.8}
.sp-low-water-grab:active .sp-low-water-tab{scale:1.12}
@media (prefers-reduced-motion:reduce){.sp-low-water .sp-low-water-run{animation:none}.sp-low-water-tab{transition:none}}
@media (forced-colors:active){.sp-low-water-sea{fill:Canvas;opacity:.7}.sp-low-water-land{fill:CanvasText}.sp-low-water-tab{border:1px solid}}
`;

export interface LowWaterProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'overlay' | 'before' | 'margin'> {
  /** One number per day, oldest first, with a short date as its name. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “orders”. */
  unit: string;
  /** Where the water stands at first. */
  level: number;
}

interface Run {
  from: number;
  days: number;
  peak: number;
}

const runsAbove = (values: readonly number[], level: number): Run[] => {
  const runs: Run[] = [];
  let open: Run | undefined;
  values.forEach((value, index) => {
    if (value <= level) return void (open = undefined);
    if (!open) runs.push((open = { from: index, days: 0, peak: index }));
    open.days += 1;
    if (value > (values[open.peak] ?? 0)) open.peak = index;
  });
  return runs;
};

/** A year of days as a coastline. Drag the water down and only the days above it stand out as islands, each run labelled with its length. */
export function LowWater({ data, unit, level: start, className, height = 280, ...props }: LowWaterProps) {
  const values = data.map(({ value }) => value);
  const domain = nice([0, extent(values)[1]], { count: 4, zero: true });
  const step = domain[1] / 100;
  const [level, setLevel] = useState(start);
  const [sea, setSea] = useState({ level: start, swell: 0, time: 0 });
  const box = useRef<HTMLDivElement>(null);
  const water = useRef({ spring: createSpring(start, 'press', 0.05), swell: 0, met: false });
  const drag = useRef<{ y: number; level: number; unit: number } | null>(null);

  const wake = useFrame(box, (frame) => {
    const { spring } = water.current;
    const was = spring.value;
    spring.target = level;
    spring.step(frame);
    // Moving the water stirs it, and it takes a moment to lie still again.
    water.current.swell = frame.still ? 0 : Math.min(5, water.current.swell * Math.exp(-frame.delta * 2.4) + (Math.abs(spring.value - was) / domain[1]) * 60);
    setSea({ level: spring.value, swell: water.current.swell, time: frame.time });
    return !spring.resting || water.current.swell > 0.15;
  });
  useEffect(() => {
    if (!water.current.met) {
      water.current.met = true;
      water.current.swell = 5;
    }
    wake();
  }, [level, wake]);

  const set = (next: number): void => setLevel(Math.round(Math.max(domain[0], Math.min(domain[1], next))));
  const key = (event: KeyboardEvent): void => {
    const to = { ArrowUp: level + step, ArrowRight: level + step, ArrowDown: level - step, ArrowLeft: level - step, PageUp: level + step * 10, PageDown: level - step * 10, Home: domain[0], End: domain[1] }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    set(to);
  };

  const runs = runsAbove(values, level);
  const above = runs.reduce((sum, { days }) => sum + days, 0);
  const longest = Math.max(0, ...runs.map(({ days }) => days));
  const says = `${above} days above ${formatNumber(level)} ${unit}, the longest run ${longest} days`;

  const place = (plot: Plot) => ({
    x: linear([0, Math.max(1, data.length - 1)], [plot.left, plot.right]),
    y: linear(domain, [plot.bottom, plot.top]),
  });

  return (
    <>
      <Style name="low-water">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-low-water', className)}
        height={height}
        margin={{ left: 34, right: 52, top: 22, bottom: 24 }}
        table={{ columns: ['Day', unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        before={() => (
          <div className="sp-low-water-head" ref={box}>
            <b>{above}</b>
            <span>
              days above {formatNumber(level)} {unit}. Longest run {longest} days.
            </span>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          return {
            count: data.length,
            at: (index) => [x(index), y(values[index] ?? 0)],
            text: (index) => `${data[index]?.name}: ${formatNumber(values[index] ?? 0)} ${unit}`,
            tip: (index) => (
              <>
                <b>{`${formatNumber(values[index] ?? 0)} ${unit}`}</b>
                {data[index]?.name}
              </>
            ),
          };
        }}
        overlay={(plot) => (
          <div
            className="sp-low-water-grab"
            data-grab=""
            role="slider"
            tabIndex={0}
            aria-label="Water level"
            aria-orientation="vertical"
            aria-valuemin={domain[0]}
            aria-valuemax={domain[1]}
            aria-valuenow={level}
            aria-valuetext={says}
            style={{ top: place(plot).y(sea.level) }}
            onPointerDown={(event: PointerEvent<HTMLElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { y: event.clientY, level, unit: (plot.bottom - plot.top) / domain[1] };
            }}
            onPointerMove={(event) => {
              const held = drag.current;
              if (held) set(held.level - (event.clientY - held.y) / held.unit);
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={key}
          >
            <span className="sp-low-water-tab">
              <i />
              {formatNumber(level)}
            </span>
          </div>
        )}
      >
        {(plot) => {
          const { x, y } = place(plot);
          const land = `M${plot.left} ${plot.bottom}${values.map((value, index) => `L${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join('')}L${plot.right} ${plot.bottom}Z`;
          const surface = Array.from({ length: 41 }, (_, index) => {
            const at = plot.left + ((plot.right - plot.left) * index) / 40;
            return `${index ? 'L' : 'M'}${at.toFixed(1)} ${(y(sea.level) + sea.swell * Math.sin(index * 0.9 - sea.time * 9)).toFixed(2)}`;
          }).join('');
          // Longest runs are labelled first, and a label that would touch one already there is left out.
          const taken: [number, number][] = [];
          const labels = [...runs]
            .sort((a, b) => b.days - a.days)
            .filter(({ days, peak }) => {
              const at: [number, number] = [Math.max(plot.left + 16, Math.min(plot.right - 16, x(peak))), y(values[peak] ?? 0) - 7];
              if (days < 2 || taken.some(([px, py]) => Math.abs(px - at[0]) < 34 && Math.abs(py - at[1]) < 16)) return false;
              taken.push(at);
              return true;
            });
          let months = '';
          return (
            <>
              <AxisY plot={plot} base={y(0)} lines={false} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX
                plot={plot}
                ticks={data.flatMap(({ name }, index) => {
                  const month = name.split(' ').at(-1) ?? '';
                  if (month === months) return [];
                  months = month;
                  return [{ at: x(index) + 8, label: month }];
                })}
              />
              <path className="sp-low-water-land" d={land} />
              <path className="sp-low-water-sea" d={`${surface}L${plot.right} ${plot.bottom}L${plot.left} ${plot.bottom}Z`} />
              <path className="sp-low-water-surface" d={surface} />
              {runs.map(({ from, days }) => (
                <line key={from} className="sp-low-water-shore" x1={x(from)} x2={x(from + days - 1) + 0.5} y1={y(sea.level)} y2={y(sea.level)} />
              ))}
              {labels.map(({ days, peak }) => (
                <text key={peak} className="sp-low-water-run" textAnchor="middle" x={Math.max(plot.left + 16, Math.min(plot.right - 16, x(peak)))} y={Math.min(y(values[peak] ?? 0), y(sea.level)) - 7}>
                  {days} d
                </text>
              ))}
            </>
          );
        }}
      </Chart>
    </>
  );
}
