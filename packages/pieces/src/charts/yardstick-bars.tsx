'use client';

import { useState, type ComponentProps } from 'react';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-yardstick-bars{display:grid;gap:6px;width:100%;font-variant-numeric:tabular-nums;color:var(--sp-ink)}
.sp-yardstick-bars-note{min-height:2.9em;font-size:13px;line-height:1.45;color:var(--sp-quiet);text-wrap:balance}
.sp-yardstick-bars-row{display:grid;grid-template-columns:1fr auto;gap:5px 12px;width:100%;padding:6px 8px 8px;border-radius:10px;text-align:start;transition:background-color 140ms,scale var(--sp-press)}
.sp-yardstick-bars-row:hover{background:var(--sp-soft)}
.sp-yardstick-bars-row:active{scale:.985}
.sp-yardstick-bars-name{font-size:14px;font-weight:550}
.sp-yardstick-bars-value{font-size:14px;text-align:end;font-weight:700}
.sp-yardstick-bars-track{grid-column:1/-1;position:relative;height:22px;perspective:500px}
.sp-yardstick-bars-bar{position:absolute;inset-block:0;inset-inline-start:0;width:calc(var(--share)*100%);border-radius:0 4px 4px 0;background:var(--sp-1);transition:background-color 200ms}
[dir=rtl] .sp-yardstick-bars-bar{border-radius:4px 0 0 4px}
.sp-yardstick-bars[data-picked] .sp-yardstick-bars-bar{background:var(--sp-line)}
.sp-yardstick-bars[data-picked] [aria-pressed=true] .sp-yardstick-bars-bar{background:var(--sp-2);box-shadow:inset 0 0 0 1.5px var(--sp-ink)}
.sp-yardstick-bars-stick{position:absolute;inset-block:0;inset-inline-start:calc(var(--at)*var(--unit)*100%);width:calc(var(--unit)*100%);transform-origin:0 50%;backface-visibility:hidden;clip-path:inset(-8px calc((1 - var(--part))*100%) -8px 0);animation:sp-yardstick-bars-walk 300ms var(--sp-both) calc(var(--at)*170ms) both}
[dir=rtl] .sp-yardstick-bars-stick{transform-origin:100% 50%;clip-path:inset(-8px 0 -8px calc((1 - var(--part))*100%))}
.sp-yardstick-bars-stick::before{content:'';position:absolute;inset:0 1px;border-radius:3px;background:var(--sp-2);box-shadow:inset 0 0 0 1.5px var(--sp-ink)}
.sp-yardstick-bars-stick::after{content:'';position:absolute;inset-inline:1px;top:1px;height:6px;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),oklch(.2 .02 260) calc(10% - 1px) 10%)}
@keyframes sp-yardstick-bars-walk{from{transform:rotateY(-180deg);translate:0 -2px}50%{translate:0 -3px}to{transform:rotateY(0);translate:0 0}}
[dir=rtl] .sp-yardstick-bars-stick{animation-name:sp-yardstick-bars-back}
@keyframes sp-yardstick-bars-back{from{transform:rotateY(180deg);translate:0 -2px}50%{translate:0 -3px}to{transform:rotateY(0);translate:0 0}}
@media (prefers-reduced-motion:reduce){.sp-yardstick-bars-row{transition:none}.sp-yardstick-bars .sp-yardstick-bars-stick{animation:none}}
@media (forced-colors:active){.sp-yardstick-bars-bar,.sp-yardstick-bars-stick::before{forced-color-adjust:none;background:CanvasText!important}.sp-yardstick-bars-stick::before{border:1px solid Canvas}}
`;

export interface YardstickBarsProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One bar per entry. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “sold”. */
  unit: string;
}

/** Bars that measure each other: pick one, and a copy of it walks end over end along every other bar. */
export function YardstickBars({ label, data, unit, className, ...props }: YardstickBarsProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const highest = Math.max(1, ...data.map(({ value }) => value));
  const chosen = picked === null ? undefined : data[picked];
  const times = (value: number): number => value / (chosen?.value || 1);
  const say = (value: number): string => `${formatNumber(times(value), { maximumFractionDigits: times(value) < 10 ? 1 : 0 })}×`;

  return (
    <>
      <Style name="yardstick-bars">{css}</Style>
      <figure aria-label={label} {...props} data-picked={chosen ? '' : undefined} className={classes('sp sp-yardstick-bars', className)}>
        <p className="sp-yardstick-bars-note" role="status">
          {chosen ? `One stick is ${chosen.name}, ${formatNumber(chosen.value)} ${unit}. The rest are so many of it.` : 'Pick a bar to use it as the yardstick.'}
        </p>
        {data.map(({ name, value }, index) => (
          <button key={name} type="button" className="sp-yardstick-bars-row" aria-pressed={picked === index} onClick={() => setPicked(picked === index ? null : index)}>
            <span className="sp-yardstick-bars-name">{name}</span>
            <span className="sp-yardstick-bars-value">{chosen ? say(value) : formatNumber(value)}</span>
            <span className="sp-yardstick-bars-track" aria-hidden="true">
              <span className="sp-yardstick-bars-bar" style={vars({ '--share': value / highest })} />
              {chosen &&
                picked !== index &&
                Array.from({ length: Math.ceil(times(value) - 0.02) }, (_, at) => (
                  // A new pick is a new stick, so it walks again from the start.
                  <span key={`${picked} ${at}`} className="sp-yardstick-bars-stick" style={vars({ '--at': at, '--unit': chosen.value / highest, '--part': Math.min(1, times(value) - at) })} />
                ))}
            </span>
          </button>
        ))}
        <table className="sp-sr">
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">{unit}</th>
              {chosen && <th scope="col">{`Times ${chosen.name}`}</th>}
            </tr>
          </thead>
          <tbody>
            {data.map(({ name, value }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{formatNumber(value)}</td>
                {chosen && <td>{say(value)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    </>
  );
}
