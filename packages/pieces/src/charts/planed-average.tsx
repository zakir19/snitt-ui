'use client';

import { useRef, useState } from 'react';
import { AxisX, AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-planed-average-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:4px;direction:initial}
.sp-planed-average-head b{display:block;font-size:30px;line-height:1.1;letter-spacing:-.02em}
.sp-planed-average-head span{white-space:nowrap;font-size:13px;color:var(--sp-quiet)}
.sp-planed-average-do{flex:none;min-height:42px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-planed-average-do:active{scale:.96}
.sp-planed-average-line{fill:none;stroke:var(--sp-ink);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-planed-average-was{fill:none;stroke:var(--sp-edge);stroke-width:1;stroke-dasharray:2 4}
.sp-planed-average-curl{fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:5;stroke:var(--sp-2)}
.sp-planed-average-grain{fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.3;stroke:var(--sp-card);opacity:.7}
[data-short]>.sp-planed-average-curl{stroke:color-mix(in oklab,var(--sp-2) 68%,var(--sp-card))}
.sp-planed-average-wood{fill:var(--sp-2);stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round}
.sp-planed-average-iron{fill:var(--sp-edge);stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){.sp-planed-average-do{transition:none}}
@media (forced-colors:active){.sp-planed-average-curl{stroke:CanvasText}.sp-planed-average-do{border:1px solid}}
`;

export interface PlanedAverageProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One number per day, oldest first. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “orders”. */
  unit: string;
  /** How many days the average looks at, centred on each day. */
  window?: number;
}

/** Seconds the plane takes from one end to the other. */
const PASS = 3.2;
/** Where on the way the plane touches the first day and leaves the last one. */
const [ON, OFF] = [0.14, 0.76];
const clamp = (value: number): number => Math.max(0, Math.min(1, value));

/** A curl of wood whose length along the spiral is exactly `length`, tighter towards its middle. */
function curl(length: number): string {
  let angle = 1.6;
  const outer = 4 + Math.sqrt(length) * 0.75;
  const points: Point[] = [];
  for (let done = 0; done <= length; done += 1.5) {
    const radius = Math.max(2.5, outer * (1 - (0.6 * done) / Math.max(1, length)));
    angle += 1.5 / radius;
    points.push([Math.cos(angle) * radius + done * 0.04, Math.sin(angle) * radius]);
  }
  return line(points);
}

/** A jagged line, and a plane that takes each spike off as a shaving as long as that day stood out. What stays is the average. */
export function PlanedAverage({ data, unit, window: days = 7, className, height = 300, ...props }: PlanedAverageProps) {
  const [planed, setPlaned] = useState(false);
  const [progress, setProgress] = useState(0);
  const at = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const half = Math.floor(days / 2);
  const average = data.map((_, index) => {
    const near = data.slice(Math.max(0, index - half), index + half + 1);
    return near.reduce((sum, { value }) => sum + value, 0) / near.length;
  });
  const domain = nice([0, extent(data.map(({ value }) => value))[1]], { count: 4, zero: true });
  // The longest curl among the days the plane has passed, so the number arrives with the shaving.
  const passed = data.length * clamp((progress - ON) / (OFF - ON));
  const out = data.reduce((best, { value }, index) => (index < passed && value - (average[index] ?? 0) > (data[best]?.value ?? 0) - (average[best] ?? 0) ? index : best), 0);
  const longest = passed > 0 ? Math.max(0, Math.round((data[out]?.value ?? 0) - (average[out] ?? 0))) : 0;
  const mean = data.reduce((sum, { value }) => sum + value, 0) / (data.length || 1);

  const wake = useFrame(box, ({ delta, still }) => {
    const goal = planed ? 1 : 0;
    // Gluing them back runs the same film backwards, and faster.
    const step = still ? 1 : delta / (planed ? PASS : PASS * 0.4);
    at.current = planed ? Math.min(goal, at.current + step) : Math.max(goal, at.current - step);
    setProgress(at.current);
    return at.current !== goal;
  });

  const scales = (plot: Plot) => ({ x: linear([0, data.length - 1 || 1], [plot.left + 6, plot.right - 6]), y: linear(domain, [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="planed-average">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-planed-average', className)}
        height={height}
        margin={{ left: 36, right: 10, top: 46, bottom: 72 }}
        table={{ columns: ['Day', unit, `${days} day average`], rows: data.map(({ name, value }, index) => [name, formatNumber(value), formatNumber(Math.round(average[index] ?? 0))]) }}
        before={() => (
          <div className="sp-planed-average-head" ref={box}>
            <div>
              <b>
                {longest > 0 ? `+${formatNumber(longest)}` : formatNumber(Math.round(mean))}
              </b>
              <span>{longest > 0 ? `longest curl, ${data[out]?.name}` : `${unit} on an average day`}</span>
            </div>
            <button
              type="button"
              className="sp-planed-average-do"
              onClick={() => {
                setPlaned(!planed);
                wake();
              }}
            >
              {planed ? 'Glue back' : 'Plane it'}
            </button>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = scales(plot);
          return {
            count: data.length,
            at: (index) => [x(index), y((planed ? average[index] : data[index]?.value) ?? 0)],
            text: (index) => `${data[index]?.name}: ${formatNumber(data[index]?.value ?? 0)} ${unit}, average ${formatNumber(Math.round(average[index] ?? 0))}`,
            tip: (index) => (
              <>
                <b>{`${formatNumber(data[index]?.value ?? 0)} ${unit}`}</b>
                {data[index]?.name}, average {formatNumber(Math.round(average[index] ?? 0))}
              </>
            ),
          };
        }}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const raw = data.map(({ value }, index): Point => [x(index), y(value)]);
          const smooth = average.map((value, index): Point => [x(index), y(value)]);
          // The mouth of the plane, along the data while it works.
          const mouth = plot.left + 6 + clamp((progress - ON) / (OFF - ON)) * (plot.right - plot.left - 12);
          const index = Math.max(0, Math.min(data.length - 1, Math.round(x.invert(mouth))));
          const sole = smooth[index]?.[1] ?? 0;
          // It rests above the sheet, comes down to the line, works, and goes back up.
          const down = progress < ON ? clamp(progress / ON) : 1 - clamp((progress - OFF) / (1 - OFF));
          const rest = progress < 0.5 ? plot.left + 34 : plot.right - 34;
          const px = rest + (mouth - rest) * down;
          const py = plot.top - 16 + (sole - plot.top + 16) * down;
          const cut = data.map((_, i) => progress > 0 && x(i) <= mouth && progress >= ON);
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} y={plot.bottom + 66} ticks={data.map(({ name }, i) => ({ at: x(i), label: name }))} />
              <path className="sp-planed-average-was" d={line(raw.slice(0, cut.lastIndexOf(true) + 1))} />
              <path className="sp-planed-average-line" d={line(raw.map((point, i) => (cut[i] ? (smooth[i] ?? point) : point)))} />
              {data.map(({ name }, i) => {
                if (!cut[i]) return null;
                const [sx, from] = raw[i] ?? [0, 0];
                const length = Math.abs(from - (smooth[i]?.[1] ?? from));
                if (length < 3) return null;
                const reached = ON + ((sx - plot.left - 6) / (plot.right - plot.left - 12)) * (OFF - ON);
                const age = (progress - reached) * PASS;
                // It rolls up over the plane, then drops to the bench under its day and rocks once.
                const fall = clamp((age - 0.18) / 0.45);
                const rise = Math.sin(clamp(age / 0.35) * Math.PI) * 16;
                const rock = fall === 1 ? Math.sin((age - 0.63) * 18) * Math.exp(-(age - 0.63) * 7) * 30 : 0;
                const sy = from - rise + (plot.bottom + 18 + (i % 3) * 9 - from) * fall ** 2;
                // Twice as long as the spike is tall, on every day alike, so it can still be seen rolled up.
                const path = curl(length * 2);
                return (
                  <g key={name} data-short={(data[i]?.value ?? 0) < (average[i] ?? 0) || undefined} transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${(fall * 200 * (i % 2 ? 1 : -1) * (1 - fall) + rock).toFixed(1)}) scale(${clamp(0.3 + age * 4)})`}>
                    <path className="sp-planed-average-curl" d={path} />
                    <path className="sp-planed-average-grain" d={path} />
                  </g>
                );
              })}
              <g transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${((1 - down) * -6).toFixed(1)})`}>
                <path className="sp-planed-average-iron" d="M-3-3L11-32l8 3.500L5-3Z" />
                <path className="sp-planed-average-wood" d="M-34-2V-17q0-3 3-3h4q1-10 8-10t6 9l2 3h8L-2-2ZM8-2l8-17h12q6 1 6 7V-2Z" />
                <rect className="sp-planed-average-wood" x="-36" y="-5" width="72" height="5" rx="2" />
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
