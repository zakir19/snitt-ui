'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Chart, Key, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { area, type Point } from '../kit/shape.ts';
import { hash } from '../kit/random.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-settling-jar-head{display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin-bottom:10px}
.sp-settling-jar .sp-settling-jar-button{min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-settling-jar-button:active{scale:.95}
.sp-settling-jar-say{font-size:13px;line-height:1.4;min-height:2.8em;color:var(--sp-quiet)}
.sp-settling-jar-glass{fill:var(--sp-card);stroke:none}
.sp-settling-jar-rim{fill:none;stroke:var(--sp-ink);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.sp-settling-jar-shine{fill:none;stroke:var(--sp-card);stroke-width:4;stroke-linecap:round;opacity:.55}
.sp-settling-jar-layer path{stroke:var(--sp-card);stroke-width:2;stroke-linejoin:round}
.sp-settling-jar-layer circle{fill:var(--sp-card);opacity:.55}
.sp-settling-jar .sp-settling-jar-name{font-size:12px;font-weight:700;paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round}
.sp-settling-jar-jar{transform-box:fill-box;transform-origin:50% 100%}
@media (prefers-reduced-motion:reduce){.sp-settling-jar-button{transition:none}}
@media (forced-colors:active){.sp-settling-jar-layer path{fill:Canvas;stroke:CanvasText}}
`;

export interface SettlingJarProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One layer per entry, the bottom one first, with one value per step. Up to six. */
  data: readonly { name: string; values: readonly number[] }[];
  /** Names of the steps along the bottom. */
  steps: readonly string[];
  /** What a value counts. */
  unit: string;
}

/** How much a series jumps around, compared with its own size. */
function jumpiness(values: readonly number[]): number {
  const mean = values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length || 1)) / (mean || 1);
}

/** A stacked area in a jar. Shake it and the steadiest layer sinks to the floor first, so the jumpy ones stop tilting the rest. */
export function SettlingJar({ data, steps, unit, label, height = 270, className, ...props }: SettlingJarProps) {
  const [sunk, setSunk] = useState(0);
  const [settling, setSettling] = useState(false);
  const jar = useRef<SVGGElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const calm = data.map((_, i) => i).sort((a, b) => jumpiness(data[a]?.values ?? []) - jumpiness(data[b]?.values ?? []));
  // The layers that have sunk lie at the bottom in order of calm. The others keep their old order above.
  const order = [...calm.slice(0, sunk), ...data.map((_, i) => i).filter((i) => !calm.slice(0, sunk).includes(i))];
  const totals = steps.map((_, at) => data.reduce((sum, { values }) => sum + (values[at] ?? 0), 0));
  const domain = nice([0, Math.max(1, ...totals)], { count: 4, zero: true });

  const shake = (): void => {
    timers.current.forEach(clearTimeout);
    if (settling) {
      setSettling(false);
      setSunk(0);
      return;
    }
    setSettling(true);
    animate(jar.current, { translate: ['0 0', '-7px 0', '7px -3px', '-6px 0', '5px -2px', '-3px 0', '0 0'], rotate: ['0deg', '-1.6deg', '1.6deg', '-1.2deg', '.8deg', '-.4deg', '0deg'] }, { duration: 520 });
    timers.current = data.map((_, i) => window.setTimeout(() => setSunk(i + 1), 420 + i * 520));
  };

  // Where each layer's lower edge lies, for every step, in the order of the stack.
  const bases = data.map((_, layer) => steps.map((__, at) => order.slice(0, order.indexOf(layer)).reduce((sum, other) => sum + (data[other]?.values[at] ?? 0), 0)));
  const place = (plot: Plot) => ({ x: linear([0, steps.length - 1], [plot.left + 4, plot.right - 4]), y: linear(domain, [plot.bottom - 4, plot.top]) });
  const sinking = sunk > 0 ? calm[sunk - 1] : undefined;

  return (
    <>
      <Style name="settling-jar">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-settling-jar', className)}
        height={height}
        margin={{ left: 6, right: 6, top: 14, bottom: 26 }}
        table={{ columns: ['Month', ...data.map(({ name }) => `${name}, ${unit}`)], rows: steps.map((step, at) => [step, ...data.map(({ values }) => formatNumber(values[at] ?? 0))]) }}
        before={() => (
          <div className="sp-settling-jar-head">
            <Key items={data.map(({ name }, i) => ({ name, color: `var(--sp-${i + 1})` }))} />
            <button type="button" className="sp-settling-jar-button" aria-pressed={settling} onClick={shake}>
              {settling ? 'Stack as before' : 'Let it settle'}
            </button>
            <p className="sp-settling-jar-say" role="status">
              {sunk === 0
                ? 'Every layer rides on the jumps of the ones below it.'
                : sunk === data.length
                  ? `Settled. ${data[calm[0] ?? 0]?.name} is the steadiest, ${data[calm.at(-1) ?? 0]?.name} the jumpiest.`
                  : `${data[calm[sunk - 1] ?? 0]?.name} sinks.`}
            </p>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          return {
            count: steps.length,
            at: (i) => [x(i), y(totals[i] ?? 0)],
            text: (i) => `${steps[i]}: ${data.map(({ name, values }) => `${name} ${formatNumber(values[i] ?? 0)}`).join(', ')} ${unit}`,
          };
        }}
      >
        {(plot) => <Layers plot={plot} data={data} bases={bases} sinking={sinking} place={place(plot)} steps={steps} jar={jar} />}
      </Chart>
    </>
  );
}

interface LayersProps {
  plot: Plot;
  data: SettlingJarProps['data'];
  bases: number[][];
  sinking: number | undefined;
  place: { x: (i: number) => number; y: (value: number) => number };
  steps: readonly string[];
  jar: React.RefObject<SVGGElement | null>;
}

function Layers({ plot, data, bases, sinking, place: { x, y }, steps, jar }: LayersProps) {
  const flat = useTween(bases.flat(), { bounce: 0, duration: 520 });
  const { left, right, bottom, top } = plot;
  const inside = useId();
  const drawn = data.map((_, i) => i).sort((a) => (a === sinking ? 1 : -1));
  return (
    <>
      <g ref={jar} className="sp-settling-jar-jar">
        <path className="sp-settling-jar-glass" d={`M${left} ${top - 6}H${right}V${bottom - 12}q0 12 -12 12H${left + 12}q-12 0 -12 -12Z`} />
        <clipPath id={inside}>
          <path d={`M${left} ${top - 30}H${right}V${bottom - 12}q0 12 -12 12H${left + 12}q-12 0 -12 -12Z`} />
        </clipPath>
        <g clipPath={`url(#${inside})`}>
          {drawn.map((layer) => {
            const { name = '', values = [] } = data[layer] ?? {};
            const low: Point[] = values.map((_, at) => [x(at), y(flat[layer * steps.length + at] ?? 0)]);
            const high: Point[] = values.map((value, at) => [x(at), y((flat[layer * steps.length + at] ?? 0) + value)]);
            const spread: Point[] = [[left, low[0]?.[1] ?? 0], ...low, [right, low.at(-1)?.[1] ?? 0]];
            const cover: Point[] = [[left, high[0]?.[1] ?? 0], ...high, [right, high.at(-1)?.[1] ?? 0]];
            // The name goes where the layer is thickest, so it has room.
            const wide = values.indexOf(Math.max(...values.slice(1, -1)), 1);
            return (
              <g key={name} className="sp-settling-jar-layer">
                <path d={area(cover, spread, 'smooth')} style={{ fill: `var(--sp-${layer + 1})` }} />
                {layer === sinking && values.map((value, at) => <circle key={at} cx={x(at) + (hash(at, layer) - 0.5) * 16} cy={((low[at]?.[1] ?? 0) + (high[at]?.[1] ?? 0)) / 2 + (hash(layer, at) - 0.5) * 8} r={value ? 2 : 0} />)}
                <text className="sp-settling-jar-name" x={x(wide)} y={((low[wide]?.[1] ?? 0) + (high[wide]?.[1] ?? 0)) / 2 + 4} textAnchor="middle">
                  {name}
                </text>
              </g>
            );
          })}
        </g>
        <path className="sp-settling-jar-shine" d={`M${left + 9} ${top + 4}V${bottom - 20}`} />
        <path className="sp-settling-jar-rim" d={`M${left - 4} ${top - 8}q4 0 4 6V${bottom - 12}q0 12 12 12H${right - 12}q12 0 12 -12V${top - 2}q0 -6 4 -6`} />
      </g>
      <g className="sp-axis" textAnchor="middle">
        {steps.map((step, i) => (i % 3 === 1 ? <text key={step} x={x(i)} y={bottom + 20}>{step}</text> : null))}
      </g>
    </>
  );
}
