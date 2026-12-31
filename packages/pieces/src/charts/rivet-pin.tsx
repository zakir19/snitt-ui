'use client';

import { Chart, Key, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-rivet-pin-head{display:flex;flex-direction:column;gap:8px;margin-bottom:8px}
.sp-rivet-pin-say{font-size:13px;color:var(--sp-quiet)}
.sp-rivet-pin-say b{display:block;font-size:22px;line-height:1.2;color:var(--sp-ink);letter-spacing:-.01em}
.sp-rivet-pin-line{fill:none;stroke:var(--c);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
.sp-rivet-pin-end{fill:var(--c);stroke:var(--sp-card);stroke-width:2}
.sp-rivet-pin .sp-rivet-pin-value{font-weight:700}
.sp-rivet-pin-mast{stroke:var(--sp-ink);stroke-width:1;stroke-dasharray:3 4}
.sp-rivet-pin-head-of{animation:sp-rivet-pin-strike var(--sp-loose)}
@keyframes sp-rivet-pin-strike{from{scale:1.7}}
@media (prefers-reduced-motion:reduce){.sp-rivet-pin-head-of{animation:none}}
.sp-rivet-pin-washer{fill:var(--sp-ink);filter:drop-shadow(0 3px 3px light-dark(rgb(0 0 0/.35),rgb(0 0 0/.8)))}
.sp-rivet-pin-dome{fill:var(--sp-soft);stroke:var(--sp-edge);stroke-width:1}
.sp-rivet-pin-glint{fill:none;stroke:var(--sp-card);stroke-width:2;stroke-linecap:round}
@media (forced-colors:active){.sp-rivet-pin-line{stroke:CanvasText}}
`;

export interface RivetPinProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** Up to four series of numbers above zero, one per step. */
  data: readonly { name: string; values: readonly number[] }[];
  /** Names of the steps. */
  steps: readonly string[];
  /** The step everything is measured from while nobody points. */
  home?: number;
}

/** Lines as sticks of a hand fan. Point at a date and they all swing to pass through one rivet there, reading 100. */
export function RivetPin({ data, steps, home = 0, label, height = 280, className, ...props }: RivetPinProps) {
  const indexed = (values: readonly number[], base: number): number[] => {
    const low = Math.floor(base);
    const a = values[low] ?? 1;
    const pin = a + ((values[low + 1] ?? a) - a) * (base - low);
    return values.map((value) => (value / (pin || 1)) * 100);
  };
  // Room for every possible pin, so the scale holds still while the lines swing.
  const every = data.flatMap(({ values }) => steps.flatMap((_, base) => indexed(values, base)));
  const domain = nice([Math.min(...every), Math.max(...every)], { count: 4 });
  const place = (plot: Plot) => ({ x: linear([0, steps.length - 1], [plot.left, plot.right]), y: linear(domain, [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="rivet-pin">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-rivet-pin', className)}
        height={height}
        margin={{ left: 10, right: 40, top: 12, bottom: 24 }}
        table={{ columns: ['Step', ...data.map(({ name }) => name)], rows: steps.map((step, i) => [step, ...data.map(({ values }) => formatNumber(values[i] ?? 0))]) }}
        before={(plot) => (
          <div className="sp-rivet-pin-head">
            <Key items={data.map(({ name }, i) => ({ name, color: `var(--sp-${i + 1})` }))} />
            <p className="sp-rivet-pin-say">
              <b>{`${steps[plot.active ?? home]} = 100`}</b>
              Point at another day to measure from there
            </p>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          return {
            count: steps.length,
            at: (i) => [x(i), y(100)],
            text: (i) => `Measured from ${steps[i]}, the last day reads ${data.map(({ name, values }) => `${name} ${Math.round(indexed(values, i).at(-1) ?? 0)}`).join(', ')}`,
            tip: (i) => steps[i],
          };
        }}
      >
        {(plot) => <Fan plot={plot} data={data} steps={steps} base={plot.active ?? home} indexed={indexed} place={place(plot)} ticks={domain} />}
      </Chart>
    </>
  );
}

interface FanProps {
  plot: Plot;
  data: RivetPinProps['data'];
  steps: readonly string[];
  base: number;
  indexed: (values: readonly number[], base: number) => number[];
  place: { x: (i: number) => number; y: ReturnType<typeof linear> };
  ticks: [number, number];
}

function Fan({ plot, data, steps, base, indexed, place: { x, y } }: FanProps) {
  // Only the pin travels. The lines are worked out from it, so they pass through it on every frame.
  const [pin = base] = useTween([base], { bounce: 0.2, duration: 420 });
  const at = Math.max(0, Math.min(steps.length - 1, pin));
  const lines = data.map(({ values }) => indexed(values, at));
  const ends = lines.map((values, i) => ({ i, at: y(values.at(-1) ?? 0) })).sort((a, b) => a.at - b.at);
  ends.forEach((end, n) => (end.at = Math.max(end.at, (ends[n - 1]?.at ?? -20) + 14)));
  const rivet = [x(at), y(100)] as const;
  return (
    <>
      {y.ticks(4).map((value) => (
        <line key={value} className="sp-grid" x1={plot.left} x2={plot.right} y1={y(value)} y2={y(value)} />
      ))}
      <line className="sp-rivet-pin-mast" x1={plot.left} x2={plot.right} y1={rivet[1]} y2={rivet[1]} />
      <line className="sp-rivet-pin-mast" x1={rivet[0]} x2={rivet[0]} y1={plot.top} y2={plot.bottom} />
      {lines.map((values, i) => {
        const points: Point[] = values.map((value, n) => [x(n), y(value)]);
        const end = points.at(-1) ?? [0, 0];
        return (
          <g key={data[i]?.name} style={vars({ '--c': `var(--sp-${i + 1})` })}>
            <path className="sp-rivet-pin-line" d={line(points)} />
            <circle className="sp-rivet-pin-end" cx={end[0]} cy={end[1]} r={4} />
            <text className="sp-rivet-pin-value" x={plot.right + 10} y={ends.find((other) => other.i === i)?.at} dy="0.32em">
              {Math.round(values.at(-1) ?? 0)}
            </text>
          </g>
        );
      })}
      <g style={{ translate: `${rivet[0]}px ${rivet[1]}px` }}>
        {/* Keyed by the day, so the head is struck home again at every new one. */}
        <g key={base} className="sp-rivet-pin-head-of">
          <circle className="sp-rivet-pin-washer" r={11} />
          <circle className="sp-rivet-pin-dome" r={7} />
          <path className="sp-rivet-pin-glint" d="M-4 0A4 4 0 0 1 0 -4" />
        </g>
      </g>
      <g className="sp-axis">
        <text x={plot.left} y={plot.bottom + 19}>{steps[0]}</text>
        <text x={plot.right} y={plot.bottom + 19} textAnchor="end">{steps.at(-1)}</text>
      </g>
    </>
  );
}
