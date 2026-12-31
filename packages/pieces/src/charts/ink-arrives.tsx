'use client';

import { useRef, useState } from 'react';
import { AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - time runs left to right in a chart
const css = `
@property --sp-ink-arrives-r{syntax:'<length>';inherits:false;initial-value:0px}
.sp-ink-arrives-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;margin-bottom:8px;font-size:13px;color:var(--sp-quiet);direction:initial}
.sp-ink-arrives-bar b{display:block;font-size:24px;line-height:1.2;font-weight:750;letter-spacing:-.02em;color:var(--sp-ink)}
.sp-ink-arrives-window{position:absolute;overflow:clip;pointer-events:none}
.sp-ink-arrives-day{position:absolute;top:0;bottom:0;left:0;transition:translate 800ms var(--sp-both),opacity 500ms}
.sp-ink-arrives-ink,.sp-ink-arrives-cap,.sp-ink-arrives-plan{position:absolute;inset-inline:2px}
.sp-ink-arrives-ink{top:0;bottom:0;--sp-ink-arrives-r:3.4px;--dot:radial-gradient(circle,var(--sp-1) var(--sp-ink-arrives-r),transparent calc(var(--sp-ink-arrives-r) + .6px));background:var(--dot) 0 100%/6px 6px,var(--dot) 3px calc(100% - 3px)/6px 6px;clip-path:inset(var(--top) 0 0 round 3px);transition:--sp-ink-arrives-r 1100ms cubic-bezier(.45,0,.3,1),clip-path 1100ms var(--sp-both)}
.sp-ink-arrives-cap{height:2px;top:var(--top);background:var(--sp-1)}
.sp-ink-arrives-plan{height:2px;top:var(--plan);background:var(--sp-ink);inset-inline:0;opacity:0;transition:opacity 300ms 500ms}
.sp-ink-arrives-day[data-past] .sp-ink-arrives-plan{opacity:1}
.sp-ink-arrives-day[data-past] .sp-ink-arrives-cap{display:none}
.sp-ink-arrives-name{position:absolute;bottom:0;inset-inline:0;text-align:center;font-size:12px;color:var(--sp-quiet)}
.sp-ink-arrives-now{position:absolute;top:0;width:0;border-left:1.5px dashed var(--sp-edge)}
.sp-ink-arrives-key{display:flex;gap:14px;flex-basis:100%;white-space:nowrap}
.sp-ink-arrives-key i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-inline-end:6px;vertical-align:-1px;background:var(--sp-1)}
.sp-ink-arrives-key span+span i{background:radial-gradient(circle,var(--sp-1) 1.3px,transparent 1.9px) 0 0/4px 4px}
.sp-ink-arrives-key s{display:inline-block;width:12px;height:2px;margin-inline-end:6px;vertical-align:3px;background:var(--sp-ink)}
@media (prefers-reduced-motion:reduce){.sp-ink-arrives-day,.sp-ink-arrives-ink,.sp-ink-arrives-plan{transition:none}}
@media (forced-colors:active){.sp-ink-arrives-ink,.sp-ink-arrives-cap,.sp-ink-arrives-plan,.sp-ink-arrives-key :is(i,s){forced-color-adjust:none}}
`;

export interface InkArrivesProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** One entry per day: what was forecast and what then happened. The chart plays through them and starts over. */
  data: readonly { name: string; forecast: number; actual: number }[];
  /** What a value counts. */
  unit: string;
  /** Seconds from one day to the next. */
  every?: number;
}

const PAST = 5;
const SHOWN = 12;
/** Dot sizes of the forecast, from tomorrow to a week out. */
const DOTS = [1.5, 1.36, 1.22, 1.1, 1, 0.9, 0.82];

/** A forecast printed as a coarse screen that thins the further ahead it is. Each day that happens floods its dots into solid ink. */
export function InkArrives({ data, unit, every = 2, className, height = 210, ...props }: InkArrivesProps) {
  // The first day in view, and how many are known. The flood comes first, the paper moves after it.
  const [{ first, known }, setPress] = useState({ first: 0, known: PAST });
  const clock = useRef(every - 0.5);
  const box = useRef<HTMLDivElement>(null);
  useFrame(box, ({ delta, still }) => {
    if (still) return false;
    clock.current += delta;
    if (known === first + PAST && clock.current >= every) {
      clock.current = 0;
      setPress({ first, known: known + 1 });
    } else if (known > first + PAST && clock.current >= every * 0.62) setPress({ first: first + 1, known });
    return true;
  });

  const day = (index: number) => data[index % (data.length || 1)] ?? { name: '', forecast: 0, actual: 0 };
  const top = nice([0, extent(data.flatMap(({ forecast, actual }) => [forecast, actual]))[1]], { count: 3, zero: true });
  const latest = day(known - 1);
  const gap = latest.actual - latest.forecast;
  const inner = (plot: Plot) => plot.bottom - plot.top;

  return (
    <>
      <Style name="ink-arrives">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-ink-arrives', className)}
        height={height}
        margin={{ left: 30, right: 0, top: 6, bottom: 22 }}
        table={{ columns: ['Day', 'Forecast', 'Actual'], rows: data.map(({ name, forecast, actual }) => [name, formatNumber(forecast), formatNumber(actual)]) }}
        before={() => (
          <div className="sp-ink-arrives-bar" ref={box}>
            <p>
              <b>{`${formatNumber(latest.actual)} ${unit}`}</b>
              {`${latest.name}, ${gap === 0 ? 'as forecast' : `${formatNumber(Math.abs(gap))} ${gap > 0 ? 'over' : 'under'} forecast`}`}
            </p>
            <p className="sp-ink-arrives-key">
              <span><i />Happened</span>
              <span><i />Forecast</span>
              <span><s />Was forecast</span>
            </p>
          </div>
        )}
        overlay={(plot) => {
          const step = (plot.right - plot.left) / SHOWN;
          return (
            <div className="sp-ink-arrives-window" style={{ left: plot.left, top: 0, width: plot.right - plot.left, height: plot.height }} aria-hidden="true">
              {/* One day more on each side, so the strip can slide in and out. */}
              {Array.from({ length: SHOWN + 2 }, (_, offset) => first - 1 + offset)
                .filter((index) => index >= 0)
                .map((index) => {
                  const entry = day(index);
                  const past = index < known;
                  const ahead = index - known;
                  const at = (value: number): string => (plot.top + inner(plot) * (1 - value / top[1])).toFixed(1) + 'px';
                  return (
                    <div key={index} className="sp-ink-arrives-day" data-past={(past && index >= PAST) || undefined} style={{ width: step, translate: (index - first) * 100 + '% 0' }}>
                      <div style={{ position: 'absolute', insetInline: 0, top: 0, bottom: plot.height - plot.bottom }}>
                        <span className="sp-ink-arrives-ink" style={vars({ '--top': at(past ? entry.actual : entry.forecast), '--sp-ink-arrives-r': past ? undefined : DOTS[Math.min(DOTS.length - 1, ahead)] + 'px' })} />
                        <span className="sp-ink-arrives-cap" style={vars({ '--top': at(past ? entry.actual : entry.forecast) })} />
                        <span className="sp-ink-arrives-plan" style={vars({ '--plan': at(entry.forecast) })} />
                      </div>
                      {index % 2 === 0 && <span className="sp-ink-arrives-name">{entry.name.split(' ')[0]}</span>}
                    </div>
                  );
                })}
              <span className="sp-ink-arrives-now" style={{ left: step * PAST, height: plot.bottom }} />
            </div>
          );
        }}
      >
        {(plot) => {
          const y = linear(top, [plot.bottom, plot.top]);
          return <AxisY plot={plot} base={y(0)} ticks={y.ticks(3).map((value) => ({ at: y(value), label: formatNumber(value) }))} />;
        }}
      </Chart>
    </>
  );
}
