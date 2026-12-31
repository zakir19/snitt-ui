'use client';

import { useId, useState, type ComponentProps } from 'react';
import { hash } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-night-curtain{display:grid;gap:14px;width:min(100%,520px);font-variant-numeric:tabular-nums}
.sp-night-curtain-strip{position:relative;container-type:inline-size;height:148px;border-radius:14px;overflow:clip;background:oklch(.925 .062 88);color:oklch(.22 .02 260)}
.sp-night-curtain-sky{position:absolute;inset:0}
.sp-night-curtain-sky[data-night]{background:oklch(.24 .05 265);color:oklch(.96 .01 260);mask:linear-gradient(90deg,#000 50%,transparent 0) repeat-x calc(var(--night)*100cqi) 0/100% 100%}
.sp-night-curtain-star{position:absolute;border-radius:50%;background:currentColor;opacity:.7}
.sp-night-curtain-city{position:absolute;inset-inline-start:var(--x);translate:-50% 0;display:grid;justify-items:center;line-height:1.25;white-space:nowrap}
.sp-night-curtain-city::before{content:'';width:2px;height:12px;margin-bottom:5px;border-radius:1px;background:currentColor;opacity:.6}
.sp-night-curtain-city[data-low]{bottom:14px}
.sp-night-curtain-city:not([data-low]){top:0}
.sp-night-curtain-city[data-low]::before{order:3;margin:5px 0 0;display:none}
.sp-night-curtain-time{font-size:19px;font-weight:700;letter-spacing:-.02em}
.sp-night-curtain-name{font-size:13px}
.sp-night-curtain label{display:grid;grid-template-columns:1fr auto;gap:2px 12px;font-size:15px;font-weight:550}
.sp-night-curtain output{font-weight:700}
.sp-night-curtain input{grid-column:1/-1;width:100%;height:32px;accent-color:var(--sp-ink);cursor:ew-resize;touch-action:pan-y}
@media (forced-colors:active){.sp-night-curtain-strip{border:1px solid}}
`;

export interface City {
  name: string;
  /** Hours ahead of UTC, such as 5.5 or -8. */
  offset: number;
}

export interface NightCurtainProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The cities, from west to east. Five or six fit a phone. */
  cities: readonly City[];
  /** Whose time the slider sets. One of the names. */
  home: string;
  /** The hour it starts at, at home. */
  defaultHour?: number;
  /** What stands above the slider. `{city}` is filled in. */
  label?: string;
}

const clock = (hour: number): string => {
  const minutes = Math.round((((hour % 24) + 24) % 24) * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};
const wrap = (value: number): number => ((value % 1) + 1) % 1;
const STARS = Array.from({ length: 34 }, (_, index) => [3 + hash(index, 1) * 94, 6 + hash(index, 2) * 88, 1 + Math.round(hash(index, 3) * 1.6)].map((value) => value.toFixed(1)));

/** The world on one strip, from west to east. Drag through the day and the night slides across it, and every clock turns light or dark exactly at its edge. */
export function NightCurtain({ cities, home, defaultHour = 9, label = 'Time in {city}', className, style, ...props }: NightCurtainProps) {
  const [hour, setHour] = useState(defaultHour);
  const id = useId();
  const utc = hour - (cities.find(({ name }) => name === home)?.offset ?? 0);
  // The strip runs from 12 hours behind to 12 ahead. Night is where the clock is past 18 and before 6.
  const night = wrap((18 - utc + 12) / 24);
  const dial = (isNight: boolean) =>
    cities.map(({ name, offset }, index) => (
      <span key={name} className="sp-night-curtain-city" data-low={index % 2 === 1 || undefined} style={vars({ '--x': `${(((offset + 12) / 24) * 100).toFixed(2)}%` })}>
        <span className="sp-night-curtain-time">{clock(utc + offset)}</span>
        <span className="sp-night-curtain-name">
          {name}
          {isNight ? null : <span className="sp-sr">{wrap((utc + offset - 6) / 24) < 0.5 ? ', day' : ', night'}</span>}
        </span>
      </span>
    ));
  return (
    <>
      <Style name="night-curtain">{css}</Style>
      <div {...props} className={classes('sp sp-night-curtain', className)} style={{ ...vars({ '--night': night.toFixed(4) }), ...style }}>
        <div className="sp-night-curtain-strip" dir="ltr">
          <div className="sp-night-curtain-sky">{dial(false)}</div>
          <div className="sp-night-curtain-sky" data-night="" aria-hidden="true">
            {STARS.map(([x, y, size]) => (
              <i key={`${x} ${y}`} className="sp-night-curtain-star" style={{ insetInlineStart: `${x}%`, top: `${y}%`, width: `${size}px`, height: `${size}px` }} />
            ))}
            {dial(true)}
          </div>
        </div>
        <label htmlFor={id}>
          {label.replace('{city}', home)}
          <output htmlFor={id}>{clock(hour)}</output>
          <input id={id} type="range" min={0} max={23.75} step={0.25} value={hour} aria-valuetext={clock(hour)} onChange={(event) => setHour(Number(event.target.value))} />
        </label>
      </div>
    </>
  );
}
