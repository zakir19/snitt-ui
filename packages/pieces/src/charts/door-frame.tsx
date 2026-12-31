'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { hash } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-door-frame-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.sp-door-frame-top b{font-size:15px;line-height:1.3}
.sp-door-frame-add{flex:none;min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-door-frame-add:active{scale:.96}
.sp-door-frame-wood{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.5}
.sp-door-frame-moulding{fill:none;stroke:var(--sp-edge);stroke-width:1;opacity:.6}
.sp-door-frame-trim{fill:var(--sp-soft);stroke:var(--sp-edge);stroke-width:1.5;stroke-linejoin:round}
.sp-door-frame-mark{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round;stroke-dasharray:1}
.sp-door-frame-row[data-active] .sp-door-frame-mark{stroke:var(--sp-1);stroke-width:3}
.sp-chart .sp-door-frame-value{font-size:15px;font-weight:700}
.sp-chart .sp-door-frame-when{font-style:italic;fill:var(--sp-quiet)}
.sp-door-frame-row[data-new] .sp-door-frame-mark{animation:sp-door-frame-draw 520ms cubic-bezier(.5,.05,.4,1) 120ms both}
.sp-door-frame-row[data-new] text{animation:sp-door-frame-write 360ms linear 660ms both}
.sp-door-frame-gap{fill:none;stroke:var(--sp-1);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sp-chart .sp-door-frame-grown{fill:var(--sp-tone-ink);font-size:14px;font-weight:700}
.sp-door-frame-grew[data-new] .sp-door-frame-gap{stroke-dasharray:1;animation:sp-door-frame-draw 420ms var(--sp-out) 900ms both}
.sp-door-frame-grew[data-new] text{animation:sp-door-frame-fade 240ms 1150ms both}
.sp-door-frame-pencil{animation:sp-door-frame-pencil 520ms cubic-bezier(.5,.05,.4,1) 120ms both}
@keyframes sp-door-frame-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes sp-door-frame-write{from{clip-path:inset(-20% 100% -20% 0)}to{clip-path:inset(-20% 0 -20% 0)}}
@keyframes sp-door-frame-fade{from{opacity:0}}
@keyframes sp-door-frame-pencil{from{translate:0 0;opacity:1}85%{opacity:1}to{translate:var(--run) 0;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-door-frame-add{transition:none}.sp-door-frame-row[data-new] *,.sp-door-frame-grew[data-new] *{animation:none!important}.sp-door-frame-pencil{display:none}}
@media (forced-colors:active){.sp-door-frame-mark,.sp-door-frame-gap{stroke:CanvasText}}
`;

export interface Mark {
  /** How high the record is. */
  value: number;
  /** When it was set, as it should be written. */
  date: string;
}

export interface DoorFrameProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the records are of, in words. */
  label: string;
  /** Every record, lowest first. The last ones can be marked by pressing. */
  records: readonly Mark[];
  /** How many of the last records are not on the frame yet. */
  ahead?: number;
  /** What a value counts, such as “orders”. */
  unit: string;
}

const HEIGHT = 350;

/** Records pencilled up a door frame with their dates. A new one draws itself higher, and the space below it shows how much it grew. */
export function DoorFrame({ label, records, ahead = 2, unit, className, ...props }: DoorFrameProps) {
  const least = Math.max(1, records.length - ahead);
  const [shown, setShown] = useState(least);
  const marks = records.slice(0, shown);
  const full = shown >= records.length;
  // The frame is made for all of them, so nothing moves when one is added. The floor is zero.
  const scale = (plot: Plot) => linear([0, Math.max(1, records.at(-1)?.value ?? 1)], [plot.bottom, plot.top]);
  const gap = (index: number): number => (records[index]?.value ?? 0) - (records[index - 1]?.value ?? 0);

  return (
    <>
      <Style name="door-frame">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-door-frame', className)}
        height={HEIGHT}
        margin={{ top: 46, right: 0, bottom: 10, left: 0 }}
        initialWidth={320}
        table={{ columns: ['Date', unit, 'More than the one before'], rows: marks.map((mark, index) => [mark.date, mark.value, index ? gap(index) : '']) }}
        explore={(plot) => ({
          count: marks.length,
          at: (index) => [plot.width / 2, scale(plot)(marks[index]?.value ?? 0)],
          find: (_, y) => marks.reduce((best, mark, index) => (Math.abs(scale(plot)(mark.value) - y) < Math.abs(scale(plot)(marks[best]?.value ?? 0) - y) ? index : best), 0),
          text: (index) => `${marks[index]?.date}: ${formatNumber(marks[index]?.value ?? 0)} ${unit}${index ? `, ${formatNumber(gap(index))} more than before` : ''}`,
          tip: () => null,
        })}
        before={() => (
          <div className="sp-door-frame-top">
            <b>{label}</b>
            <button type="button" className="sp-door-frame-add" onClick={() => setShown(full ? least : shown + 1)}>
              {full ? 'Start again' : 'Mark a record'}
            </button>
          </div>
        )}
      >
        {(plot) => {
          const y = scale(plot);
          const from = 22;
          const wide = Math.min(plot.width - 62, 300);
          const to = from + wide;
          const looked = plot.active !== null && plot.active > 0 ? plot.active : shown - 1;
          const low = y(records[looked - 1]?.value ?? 0);
          const high = y(records[looked]?.value ?? 0);
          const rail = to + 12;
          /** A pencil line is never quite straight. */
          const stroke = (index: number, height: number): string =>
            line(Array.from({ length: 6 }, (_, at): Point => [from + (wide * at) / 5, height + (hash(index, at) - 0.5) * 1.8]));
          return (
            <>
              <rect className="sp-door-frame-wood" x="8" y="10" width={wide + 28} height={HEIGHT - 11} />
              <path className="sp-door-frame-moulding" d={`M15 10V${HEIGHT}M${wide + 29} 10V${HEIGHT}`} />
              {/* The head of the casing, the block each side stands on, and the skirting that runs on along the wall. */}
              <path className="sp-door-frame-trim" d={`M2 1H${wide + 42}L${wide + 36} 11H8Z`} />
              <path className="sp-door-frame-trim" d={`M${wide + 36} ${HEIGHT - 16}H${plot.width}V${HEIGHT - 1}H${wide + 36}Z`} />
              <path className="sp-door-frame-trim" d={`M4 ${HEIGHT - 28}h15v27h-15ZM${wide + 25} ${HEIGHT - 28}h15v27h-15Z`} />
              {marks.map((mark, index) => {
                const at = y(mark.value);
                const fresh = index >= least && index === shown - 1;
                return (
                  <g key={mark.date} className="sp-door-frame-row" data-new={fresh || undefined} data-active={plot.active === index || undefined}>
                    <path className="sp-door-frame-mark" pathLength="1" d={stroke(index, at)} />
                    <text className="sp-door-frame-value" x={from + 4} y={at - 5}>
                      {formatNumber(mark.value)}
                    </text>
                    <text className="sp-door-frame-when" x={to - 2} y={at - 5} textAnchor="end">
                      {mark.date}
                    </text>
                    {fresh && (
                      <g className="sp-door-frame-pencil" style={{ ['--run' as string]: `${wide}px` }}>
                        <g transform={`translate(${from} ${at}) rotate(38)`}>
                          <path d="M0 0l-4 -9h8Z" fill="var(--sp-ink)" />
                          <rect x="-4" y="-42" width="8" height="33" fill="var(--sp-2)" stroke="var(--sp-ink)" />
                        </g>
                      </g>
                    )}
                  </g>
                );
              })}
              {looked > 0 && (
                <g key={looked} className="sp-door-frame-grew" data-new={(looked >= least && looked === shown - 1 && plot.active === null) || undefined}>
                  <path className="sp-door-frame-gap" pathLength="1" d={`M${rail - 5} ${low}H${rail}V${high}H${rail - 5}`} />
                  <text className="sp-door-frame-grown" x={rail + 6} y={(low + high) / 2} dy=".35em">
                    {`+${formatNumber(gap(looked))}`}
                  </text>
                </g>
              )}
            </>
          );
        }}
      </Chart>
    </>
  );
}
