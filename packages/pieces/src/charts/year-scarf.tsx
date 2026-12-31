'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { spotOn } from '../kit/pointer.ts';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a scarf hangs in the middle with its loose yarn on one side
/** Two stitches side by side, which repeat into the V of a knitted row. */
const STITCH = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='9'%3E%3Cellipse cx='2.7' cy='4.5' rx='2.3' ry='5.2' transform='rotate(-32 2.7 4.5)'/%3E%3Cellipse cx='7.3' cy='4.5' rx='2.3' ry='5.2' transform='rotate(32 7.3 4.5)'/%3E%3C/svg%3E\")";

const css = `
.sp-year-scarf{position:relative;width:100%;max-width:320px;margin-inline:auto;color:var(--sp-ink);direction:ltr;font-variant-numeric:tabular-nums}
.sp-year-scarf-key{display:flex;justify-content:center;align-items:center;gap:6px;font-size:12px;color:var(--sp-quiet);padding-block:8px 14px}
.sp-year-scarf-key i,.sp-year-scarf-row i{background:var(--c);-webkit-mask:${STITCH} 0 0/10px 9px;mask:${STITCH} 0 0/10px 9px}
.sp-year-scarf-key i{width:20px;height:9px}
.sp-year-scarf-work{position:relative;margin-inline:40px 100px;border-radius:6px;touch-action:pan-y;cursor:crosshair}
.sp-year-scarf-row{display:block;position:relative;height:8px;view-timeline:--sp-year-scarf-row}
.sp-year-scarf-row i{position:absolute;inset:0 0 -1px;transition:translate var(--sp-pop),opacity 120ms}
.sp-year-scarf-row[data-pulled] i{opacity:.28;translate:8px 0}
.sp-year-scarf-month{position:absolute;right:calc(100% + 8px);top:-4px;font-size:12px;color:var(--sp-quiet)}
.sp-year-scarf-month::after{content:'';position:absolute;left:calc(100% + 2px);top:8px;width:5px;height:1px;background:var(--sp-edge)}
.sp-year-scarf-fringe{height:22px;background:repeating-linear-gradient(90deg,transparent 0 3px,color-mix(in oklab,var(--sp-1) 70%,var(--sp-card)) 3px 5px,transparent 5px 10px)}
.sp-year-scarf-yarn{position:absolute;left:100%;width:112px;height:0;pointer-events:none}
.sp-year-scarf-yarn svg{position:absolute;left:0;top:-14px;overflow:visible}
.sp-year-scarf-yarn path{fill:none;stroke:var(--c);stroke-width:3;stroke-linecap:round;stroke-dasharray:200;animation:sp-year-scarf-pull var(--sp-settle) both}
.sp-year-scarf-tag{position:absolute;left:14px;top:18px;width:max-content;padding:5px 9px;border-radius:8px;background:var(--sp-ink);color:var(--sp-paper);font-size:12px;line-height:1.35;animation:sp-year-scarf-tag var(--sp-pop) 60ms both}
.sp-year-scarf-tag b{display:block;font-size:15px}
.sp-year-scarf-needles{position:sticky;top:74%;height:0;z-index:2;pointer-events:none}
.sp-year-scarf-needles svg{position:absolute;left:16px;top:-22px;width:calc(100% - 88px);height:44px;overflow:visible;animation:sp-year-scarf-click 1s linear both;animation-timeline:scroll(nearest)}
@keyframes sp-year-scarf-knit{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@keyframes sp-year-scarf-back{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}
@keyframes sp-year-scarf-click{${Array.from({ length: 41 }, (_, i) => `${i * 2.5}%{rotate:${i % 2 ? 1.6 : -1.6}deg}`).join('')}}
@keyframes sp-year-scarf-pull{from{stroke-dashoffset:200}}
@keyframes sp-year-scarf-tag{from{opacity:0;translate:-10px 0}}
.sp-year-scarf-needles{display:none}
@supports (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){
.sp-year-scarf-needles{display:block}
.sp-year-scarf-row i{animation:sp-year-scarf-knit linear both;animation-timeline:--sp-year-scarf-row;animation-range:cover 23% cover 27%}
.sp-year-scarf-row:nth-of-type(even) i{animation-name:sp-year-scarf-back}
}}
@media (prefers-reduced-motion:reduce){.sp-year-scarf-row i{transition:none}.sp-year-scarf-yarn path,.sp-year-scarf-tag{animation:none}}
@media (forced-colors:active){.sp-year-scarf-row i,.sp-year-scarf-key i{forced-color-adjust:none}}
`;

export interface YearScarfProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One entry per day, oldest first. The month is read from the name, such as “3 Mar”. */
  days: readonly { name: string; value: number }[];
  /** What a value counts. */
  unit: string;
}

const LEVELS = [28, 46, 68, 100].map((share) => `color-mix(in oklab,var(--sp-1) ${share}%,var(--sp-card))`).concat('color-mix(in oklab,var(--sp-1) 52%,var(--sp-ink))');
const ROW = 8;

/** A year knitted one row a day, darker for more. Scrolling knits it, and pointing at a row pulls its yarn loose with the date and figure on the end. */
export function YearScarf({ label, days, unit, className, ...props }: YearScarfProps) {
  const [active, setActive] = useState<number | null>(null);
  const work = useRef<HTMLDivElement>(null);
  const most = Math.max(1, ...days.map(({ value }) => value));
  const colour = (value: number): string => LEVELS[Math.min(4, Math.floor((value / most) * 5))] ?? '';
  const day = active === null ? undefined : days[active];
  const said = (index: number): string => `${days[index]?.name}: ${formatNumber(days[index]?.value ?? 0)} ${unit}`;

  const look = (event: PointerEvent<HTMLElement>): void => {
    setActive(Math.max(0, Math.min(days.length - 1, Math.floor(spotOn(event.currentTarget, event).y / ROW))));
  };
  const walk = (event: KeyboardEvent): void => {
    const from = active ?? 0;
    const to = { ArrowDown: from + 1, ArrowRight: from + 1, ArrowUp: from - 1, ArrowLeft: from - 1, PageDown: from + 30, PageUp: from - 30, Home: 0, End: days.length - 1 }[event.key];
    if (event.key === 'Escape') setActive(null);
    if (to === undefined) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(days.length - 1, to));
    setActive(next);
    work.current?.children[next]?.scrollIntoView({ block: 'center' });
  };

  return (
    <>
      <Style name="year-scarf">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-year-scarf', className)}>
        <div className="sp-year-scarf-key" aria-hidden="true">
          Fewer
          {LEVELS.map((level) => (
            <i key={level} style={vars({ '--c': level })} />
          ))}
          More
        </div>
        <div className="sp-year-scarf-needles" aria-hidden="true">
          <svg viewBox="0 0 200 44" preserveAspectRatio="none">
            <path d="M-8 30L206 12" stroke="var(--sp-edge)" strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d="M-8 30h.01" stroke="var(--sp-edge)" strokeWidth="14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d="M-4 12L212 30" stroke="var(--sp-ink)" strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d="M212 30h.01" stroke="var(--sp-ink)" strokeWidth="14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div
          ref={work}
          className="sp-year-scarf-work"
          role="slider"
          tabIndex={0}
          aria-label={`${label}, one day at a time`}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={Math.max(0, days.length - 1)}
          aria-valuenow={active ?? 0}
          aria-valuetext={said(active ?? 0)}
          onPointerMove={look}
          onPointerDown={look}
          onPointerLeave={() => setActive(null)}
          onKeyDown={walk}
          onBlur={() => setActive(null)}
        >
          {days.map(({ name, value }, index) => (
            <span key={name} className="sp-year-scarf-row" data-pulled={index === active || undefined}>
              {name.startsWith('1 ') && <span className="sp-year-scarf-month">{name.slice(2)}</span>}
              <i style={vars({ '--c': colour(value) })} />
            </span>
          ))}
          {day && active !== null && (
            <div key={active} className="sp-year-scarf-yarn" style={{ top: active * ROW + ROW / 2, ...vars({ '--c': colour(Math.max(day.value, most * 0.6)) }) }} aria-hidden="true">
              <svg width="112" height="56">
                <path d="M0 14c14-2 20 4 14 10s-14 0-4-6c12-7 14 14 24 14" />
              </svg>
              <span className="sp-year-scarf-tag">
                <b>{`${formatNumber(day.value)} ${unit}`}</b>
                {day.name}
              </span>
            </div>
          )}
        </div>
        <div className="sp-year-scarf-fringe" style={{ marginInline: '40px 100px' }} />
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">{unit}</th>
              </tr>
            </thead>
            <tbody>
              {days.map(({ name, value }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
