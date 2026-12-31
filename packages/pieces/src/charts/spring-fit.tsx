'use client';

import { useRef, useState } from 'react';
import { AxisX, AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-spring-fit{position:relative;width:100%}
.sp-spring-fit-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:64px;margin-bottom:6px}
.sp-spring-fit-slope{font-size:13px;line-height:1.35;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
.sp-spring-fit-slope b{display:block;font-size:26px;font-weight:750;color:var(--sp-ink);letter-spacing:-.02em}
.sp-spring-fit-button{flex:none;min-height:40px;padding:0 12px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-spring-fit-button:active{scale:.96}
.sp-spring-fit-stage{position:relative;direction:ltr}
.sp-spring-fit-coil{fill:none;stroke:var(--sp-quiet);stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round}
.sp-spring-fit-rod{stroke:var(--sp-1);stroke-width:7;stroke-linecap:round}
.sp-spring-fit-collar{fill:var(--sp-card);stroke:var(--sp-1);stroke-width:2}
.sp-spring-fit-point{fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:2}
.sp-spring-fit-point[data-off]{fill:var(--sp-card);stroke:var(--sp-edge);stroke-dasharray:3 2}
.sp-spring-fit-hit{position:absolute;width:32px;height:32px;margin:-16px;border-radius:50%;transition:background-color 140ms}
.sp-spring-fit-hit:hover{background:color-mix(in oklab,var(--sp-ink) 12%,transparent)}
@media (prefers-reduced-motion:reduce){.sp-spring-fit-button{transition:none}}
@media (forced-colors:active){.sp-spring-fit-rod{stroke:Highlight}.sp-spring-fit-point{fill:CanvasText}}
`;

export interface SpringFitProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One point per entry. */
  data: readonly { name: string; x: number; y: number }[];
  /** Names of the two numbers. */
  names: readonly [x: string, y: string];
  /** Which point the button unhooks and hooks again. */
  outlier?: number;
}

const MARGIN = { left: 36, right: 12, top: 10, bottom: 38 };

/** The line that makes the summed squares of the upright distances smallest, as height at `middle` and slope. */
function fit(points: readonly { x: number; y: number }[], middle: number): [number, number] {
  const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
  const mx = mean(points.map(({ x }) => x));
  const my = mean(points.map(({ y }) => y));
  const slope = points.reduce((sum, { x, y }) => sum + (x - mx) * (y - my), 0) / (points.reduce((sum, { x }) => sum + (x - mx) ** 2, 0) || 1);
  return [my + slope * (middle - mx), slope];
}

/** A coil from a point to the rod. It has the same turns at any length, so a stretched one looks stretched. */
function coil(x: number, from: number, to: number): string {
  const length = to - from;
  const turns = 7;
  const zigzag = Array.from({ length: turns * 2 }, (_, index) => `L${(x + (index % 2 ? 5 : -5)).toFixed(1)} ${(from + length * (0.16 + (0.68 * (index + 0.5)) / (turns * 2))).toFixed(1)}`).join('');
  return `M${x} ${from.toFixed(1)}L${x} ${(from + length * 0.16).toFixed(1)}${zigzag}L${x} ${(from + length * 0.84).toFixed(1)}L${x} ${to.toFixed(1)}`;
}

/** A line of best fit you can feel. Every point pulls a rigid rod with a spring, and unhooking one sets the rod swinging until it finds the new line. */
export function SpringFit({ data, names, outlier = 0, className, height = 290, ...props }: SpringFitProps) {
  const [off, setOff] = useState<readonly number[]>([]);
  const middle = data.reduce((sum, { x }) => sum + x, 0) / (data.length || 1);
  const hooked = data.filter((_, index) => !off.includes(index));
  const goal = fit(hooked, middle);
  const [rod, setRod] = useState<[number, number]>(goal);
  const body = useRef({ level: goal[0], slope: goal[1], rise: 0, spin: 0 });
  const stage = useRef<HTMLDivElement>(null);

  const wake = useFrame(stage, ({ delta, still }) => {
    const state = body.current;
    if (still) Object.assign(state, { level: goal[0], slope: goal[1], rise: 0, spin: 0 });
    else {
      const spread = hooked.reduce((sum, { x }) => sum + (x - middle) ** 2, 0) || 1;
      for (let part = 0; part < 4; part += 1) {
        const dt = delta / 4;
        // Each spring pulls in proportion to how far it is stretched. Together that is the gradient of the squares.
        const pull = hooked.reduce((sum, { x, y }) => sum + (y - state.level - state.slope * (x - middle)), 0) / (hooked.length || 1);
        const twist = hooked.reduce((sum, { x, y }) => sum + (x - middle) * (y - state.level - state.slope * (x - middle)), 0) / spread;
        state.rise += (pull * 90 - state.rise * 3.2) * dt;
        state.spin += (twist * 90 - state.spin * 3.2) * dt;
        state.level += state.rise * dt;
        state.slope += state.spin * dt;
      }
    }
    const done = Math.abs(state.level - goal[0]) < 0.05 && Math.abs(state.slope - goal[1]) < 0.003 && Math.abs(state.rise) < 0.3 && Math.abs(state.spin) < 0.02;
    if (done) Object.assign(state, { level: goal[0], slope: goal[1], rise: 0, spin: 0 });
    setRod([state.level, state.slope]);
    return !done;
  });

  const toggle = (index: number): void => {
    setOff((now) => (now.includes(index) ? now.filter((other) => other !== index) : data.length - now.length > 2 ? [...now, index] : now));
    wake();
  };

  const across = nice(extent(data.map(({ x }) => x)), { count: 5 });
  const up = nice([0, extent(data.map(({ y }) => y))[1]], { count: 4, zero: true });
  const scales = (plot: Plot) => ({ x: linear(across, [plot.left + 10, plot.right - 10]), y: linear(up, [plot.bottom, plot.top]) });
  const share = (value: number, [low, high]: [number, number]): number => (value - low) / (high - low || 1);
  const signed = (value: number): string => `${value < 0 ? '−' : '+'}${formatNumber(Math.abs(value), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;

  return (
    <>
      <Style name="spring-fit">{css}</Style>
      <div className={classes('sp sp-spring-fit', className)}>
        <div className="sp-spring-fit-bar">
          <p className="sp-spring-fit-slope" aria-hidden="true">
            {/* The answer, not where the rod happens to be while it swings. */}
            <b>{signed(goal[1])}</b>
            {`${names[1].toLowerCase()} per ${names[0]}`}
          </p>
          <span className="sp-sr" role="status">{`Best fit with ${hooked.length} of ${data.length} points: ${signed(goal[1])} ${names[1]} per ${names[0]}`}</span>
          <button type="button" className="sp-spring-fit-button" onClick={() => toggle(outlier)}>
            {off.includes(outlier) ? 'Hook it back' : `Unhook ${data[outlier]?.name}`}
          </button>
        </div>
        <div className="sp-spring-fit-stage" ref={stage}>
          <Chart {...props} height={height} margin={MARGIN} table={{ columns: ['Name', ...names, 'On the line'], rows: data.map(({ name, x, y }, index) => [name, formatNumber(x), formatNumber(y), off.includes(index) ? 'left out' : 'counted']) }}>
            {(plot) => {
              const { x, y } = scales(plot);
              const line = (value: number): number => rod[0] + rod[1] * (value - middle);
              const [left, right] = [plot.left + 2, plot.right - 2];
              return (
                <>
                  <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
                  <AxisX plot={plot} ticks={x.ticks(5).map((value) => ({ at: x(value), label: formatNumber(value) }))} />
                  <g className="sp-axis">
                    <text x={plot.right} y={plot.bottom + 34} textAnchor="end">{`${names[0]} →`}</text>
                  </g>
                  {data.map((point, index) =>
                    off.includes(index) ? null : <path key={point.name} className="sp-spring-fit-coil" d={coil(x(point.x), y(point.y), y(line(point.x)))} />,
                  )}
                  <line className="sp-spring-fit-rod" x1={left} y1={y(line(x.invert(left)))} x2={right} y2={y(line(x.invert(right)))} />
                  {data.map((point, index) => (
                    <g key={point.name}>
                      {!off.includes(index) && <circle className="sp-spring-fit-collar" cx={x(point.x)} cy={y(line(point.x))} r="3" />}
                      <circle className="sp-spring-fit-point" data-off={off.includes(index) || undefined} cx={x(point.x)} cy={y(point.y)} r="6.5" />
                    </g>
                  ))}
                </>
              );
            }}
          </Chart>
          {data.map((point, index) => {
            const at = share(point.x, across);
            return (
              <button
                key={point.name}
                type="button"
                className="sp-spring-fit-hit"
                aria-pressed={!off.includes(index)}
                aria-label={`${point.name}: ${formatNumber(point.x)} ${names[0]}, ${formatNumber(point.y)} ${names[1]}. Hooked to the line`}
                style={{
                  left: `calc(${MARGIN.left + 10}px + (100% - ${MARGIN.left + MARGIN.right + 20}px) * ${at.toFixed(4)})`,
                  top: height - MARGIN.bottom - share(point.y, up) * (height - MARGIN.top - MARGIN.bottom),
                }}
                onClick={() => toggle(index)}
              />
            );
          })}
        </div>
      </div>
    </>
  );
}
