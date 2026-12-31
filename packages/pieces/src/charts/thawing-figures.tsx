'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { AxisX, AxisY, Chart, useTween, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { band, formatNumber, linear, nice } from '../kit/scale.ts';
import { bar } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-thawing-figures-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.sp-thawing-figures-top b{display:block;font-size:17px;line-height:1.3}
.sp-thawing-figures-top span{font-size:13px;color:var(--sp-quiet)}
.sp-thawing-figures-pause{flex:none;min-height:36px;min-width:72px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-thawing-figures-pause:active{scale:.95}
.sp-thawing-figures-water{fill:var(--sp-1);transition:clip-path 900ms cubic-bezier(.5,0,.3,1)}
.sp-thawing-figures-ice{stroke:var(--sp-1);stroke-width:1.5;transition:clip-path 900ms cubic-bezier(.5,0,.3,1)}
.sp-thawing-figures-bar[data-frozen] .sp-thawing-figures-water{clip-path:inset(100% 0 0 0)}
.sp-thawing-figures-bar:not([data-frozen]) .sp-thawing-figures-ice{clip-path:inset(100% 0 0 0)}
.sp-thawing-figures-drop{fill:var(--sp-1);opacity:0;animation:sp-thawing-figures-fall 620ms cubic-bezier(.5,0,.9,.5) both}
.sp-thawing-figures-was{animation:sp-thawing-figures-in 300ms 700ms both}
.sp-thawing-figures-was path{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round}
.sp-chart .sp-thawing-figures-was text{font-weight:700}
@keyframes sp-thawing-figures-fall{8%{opacity:1}85%{opacity:1}to{translate:0 var(--fall);opacity:0}}
@keyframes sp-thawing-figures-in{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-thawing-figures-pause,.sp-thawing-figures-water,.sp-thawing-figures-ice{transition:none}.sp-thawing-figures-drop{display:none}.sp-thawing-figures-was{animation:none}}
@media (forced-colors:active){.sp-thawing-figures-water{fill:CanvasText}.sp-thawing-figures-ice{stroke:CanvasText}}
`;

/** Seconds from one figure thawing to the next, and how long they all stay thawed. */
const EVERY = 1.3;
const REST = 4;

export interface Figure {
  name: string;
  value: number;
  /** What was first reported, for a figure that could still change. It stands frozen until it is confirmed. */
  first?: number;
}

export interface ThawingFiguresProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the bars show, in words. */
  label: string;
  /** Oldest first. The ones with `first` thaw in this order. */
  data: readonly Figure[];
  /** What a value counts, such as “pairs”. */
  unit: string;
}

/** Figures that may still change stand as frost. Once confirmed they melt to their true height and leave a notch where they first stood. */
export function ThawingFigures({ label, data, unit, className, ...props }: ThawingFiguresProps) {
  const frost = useId();
  const open = data.flatMap((item, index) => (item.first === undefined ? [] : [index]));
  const [thawed, setThawed] = useState(0);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(EVERY * 0.6);

  const wake = useFrame(box, ({ delta, still }) => {
    if (still) {
      setThawed(open.length);
      return false;
    }
    if (paused) return false;
    clock.current = (clock.current + delta) % (open.length * EVERY + REST);
    setThawed(Math.min(open.length, Math.floor(clock.current / EVERY)));
  });

  const isFrozen = (index: number): boolean => open.indexOf(index) >= thawed;
  const shown = data.map((item, index) => (item.first !== undefined && isFrozen(index) ? item.first : item.value));
  const values = useTween(shown, { bounce: 0, duration: 900 }, undefined, box);
  const max = nice([0, Math.max(1, ...data.flatMap((item) => [item.value, item.first ?? 0]))], { count: 4, zero: true })[1];
  const scales = (plot: Plot) => ({ x: band(data.length, [plot.left, plot.right], 0.26), y: linear([0, max], [plot.bottom, plot.top]) });
  const left = open.length - thawed;
  const say = (index: number): string => {
    const item = data[index];
    if (!item) return '';
    if (item.first === undefined) return `${formatNumber(item.value)} ${unit}, confirmed`;
    return isFrozen(index) ? `${formatNumber(item.first)} ${unit}, may still change` : `${formatNumber(item.value)} ${unit}, first ${formatNumber(item.first)}`;
  };

  return (
    <>
      <Style name="thawing-figures">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-thawing-figures', className)}
        height={270}
        margin={{ top: 24, right: 4, bottom: 26, left: 36 }}
        table={{
          columns: ['Period', `Confirmed ${unit}`, 'First report'],
          rows: data.map((item, index) => [item.name, item.first !== undefined && isFrozen(index) ? 'not yet' : item.value, item.first ?? '']),
        }}
        explore={(plot) => ({
          count: data.length,
          at: (index) => [scales(plot).x(index) + scales(plot).x.size / 2, scales(plot).y(values[index] ?? 0)],
          text: (index) => `${data[index]?.name}: ${say(index)}`,
          tip: (index) => (
            <>
              <b>{data[index]?.name}</b>
              {say(index)}
            </>
          ),
        })}
        before={() => (
          <div className="sp-thawing-figures-top" ref={box}>
            <div>
              <b>{label}</b>
              <span>{left ? `${left} still frozen, they may change` : 'All confirmed'}</span>
            </div>
            <button
              type="button"
              className="sp-thawing-figures-pause"
              onClick={() => {
                setPaused(!paused);
                wake();
              }}
            >
              {paused ? 'Play' : 'Pause'}
            </button>
          </div>
        )}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          return (
            <>
              <defs>
                {/* Frost: crystals of three sizes, each turned its own way, with rime between them. The tile is large so the repeat does not show. */}
                <pattern id={frost} width="37" height="47" patternUnits="userSpaceOnUse">
                  <rect width="37" height="47" fill="var(--sp-card)" />
                  <rect width="37" height="47" fill="var(--sp-1)" opacity=".1" />
                  <g stroke="var(--sp-1)" strokeWidth="1" strokeLinecap="round" fill="none" opacity=".65">
                    {[
                      [10, 9, 7, 8],
                      [28, 24, 5.5, 37],
                      [9, 34, 4, 52],
                      [29, 43, 3, 0],
                      [25, 5, 2.5, 20],
                    ].map(([cx, cy, arm = 0, turn]) => (
                      <path key={cx} transform={`translate(${cx} ${cy}) rotate(${turn})`} d={`M0 ${-arm}V${arm}M${-arm * 0.87} ${-arm / 2}L${arm * 0.87} ${arm / 2}M${-arm * 0.87} ${arm / 2}L${arm * 0.87} ${-arm / 2}M-2 ${1 - arm}L0 ${3 - arm}L2 ${1 - arm}M-2 ${arm - 1}L0 ${arm - 3}L2 ${arm - 1}`} />
                    ))}
                    <path d="M18 15h.1M3 22h.1M19 31h.1M17 45h.1M34 13h.1M2 2h.1" strokeWidth="2" />
                  </g>
                </pattern>
              </defs>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} ticks={data.map((item, index) => ({ at: x(index) + x.size / 2, label: item.name }))} />
              {data.map((item, index) => {
                const value = values[index] ?? 0;
                const outline = bar(x(index), y(value), x.size, y(0) - y(value), 4);
                const melted = item.first !== undefined && !isFrozen(index);
                const change = item.value - (item.first ?? item.value);
                const was = y(item.first ?? 0);
                const middle = x(index) + x.size / 2;
                return (
                  <g key={item.name} className="sp-thawing-figures-bar" data-frozen={(item.first !== undefined && !melted) || undefined}>
                    <path className="sp-thawing-figures-water" d={outline} />
                    {item.first !== undefined && <path className="sp-thawing-figures-ice" d={outline} fill={`url(#${frost})`} />}
                    {melted && (
                      <>
                        {[0.18, 0.82, 0.5].map((across, drop) => (
                          <path
                            key={drop}
                            className="sp-thawing-figures-drop"
                            d={`M${x(index) + x.size * across} ${was - 3}q4.500 6.500 4.500 9a4.500 4.500 0 0 1 -9 0q0 -2.500 4.500 -9Z`}
                            style={{ ['--fall' as string]: `${Math.max(24, y(item.value) - was + 16)}px`, animationDelay: `${drop * 170}ms` }}
                          />
                        ))}
                        <g className="sp-thawing-figures-was">
                          <path d={`M${x(index) - 2} ${was}h${x.size + 4}`} />
                          <text x={middle} y={Math.min(was, y(item.value)) - 7} textAnchor="middle">
                            {change < 0 ? `−${formatNumber(-change)}` : `+${formatNumber(change)}`}
                          </text>
                        </g>
                      </>
                    )}
                  </g>
                );
              })}
            </>
          );
        }}
      </Chart>
    </>
  );
}
