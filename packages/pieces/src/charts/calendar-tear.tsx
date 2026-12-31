'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-calendar-tear{display:grid;justify-items:center;gap:14px;width:100%;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-calendar-tear-pad{position:relative;width:132px;height:172px;transition:scale var(--sp-press)}
.sp-calendar-tear-pad:active{scale:.98}
.sp-calendar-tear-bind{position:absolute;z-index:3;inset-inline:-6px;top:-2px;height:20px;border-radius:6px;background:var(--sp-ink)}
.sp-calendar-tear-bind::before,.sp-calendar-tear-bind::after{content:'';position:absolute;top:6px;inset-inline-start:22px;width:8px;height:8px;border-radius:50%;background:var(--sp-paper)}
.sp-calendar-tear-bind::after{inset-inline-start:auto;inset-inline-end:22px}
.sp-calendar-tear-leaf{position:absolute;inset-inline-start:0;top:calc(var(--n)*3px);width:132px;height:172px;border:1px solid var(--sp-edge);border-radius:4px 4px 8px 8px;background:var(--sp-card)}
.sp-calendar-tear-sheet{position:absolute;inset:0;display:block;overflow:clip;border:1px solid var(--sp-edge);border-radius:4px 4px 8px 8px;background:var(--sp-card);text-align:center}
.sp-calendar-tear-sheet small{position:absolute;inset-inline:0;top:24px;font-size:13px;color:var(--sp-quiet)}
.sp-calendar-tear-sheet strong{position:absolute;inset-inline:0;top:38px;font-size:56px;line-height:1.1;font-weight:750;letter-spacing:-.04em}
.sp-calendar-tear-ink{position:absolute;inset-inline:0;bottom:0;height:calc(var(--v)*56px);background:var(--sp-1)}
.sp-calendar-tear-count{position:absolute;inset-inline:0;bottom:calc(var(--v)*56px + 3px);font-size:13px;font-weight:600}
.sp-calendar-tear-shelf{display:grid;grid-template-columns:repeat(var(--of),minmax(0,1fr));gap:3px;width:min(100%,340px);height:108px;border-bottom:4px solid var(--sp-ink);direction:ltr}
.sp-calendar-tear-slot{position:relative;align-self:end;height:104px}
.sp-calendar-tear-stood{position:absolute;inset:0;overflow:clip;background:var(--sp-card);box-shadow:0 0 0 1px var(--sp-line);clip-path:polygon(0 4px,15% 0,30% 5px,48% 1px,62% 6px,80% 1px,100% 4px,100% 100%,0 100%);text-align:center;font-size:12px}
.sp-calendar-tear-due{position:absolute;inset:0;border:1px dashed var(--sp-edge);border-bottom:0;border-radius:4px 4px 0 0;padding-top:7px;text-align:center;font-size:12px;color:var(--sp-quiet)}
.sp-calendar-tear-stood b{position:absolute;inset-inline:0;top:8px;font-weight:700}
.sp-calendar-tear-stood .sp-calendar-tear-ink{height:calc(var(--v)*64px)}
.sp-calendar-tear-stood .sp-calendar-tear-count{bottom:calc(var(--v)*64px + 2px);font-size:12px;font-weight:500;color:var(--sp-quiet)}
.sp-calendar-tear-fly{position:absolute;z-index:4;box-shadow:0 8px 18px oklch(.2 .02 260/.2);inset:0;pointer-events:none;visibility:hidden}
.sp-calendar-tear-note{font-size:13px;color:var(--sp-quiet);min-height:1.45em;text-align:center}
@media (prefers-reduced-motion:reduce){.sp-calendar-tear-pad{transition:none}}
@media (forced-colors:active){.sp-calendar-tear-ink{background:CanvasText}.sp-calendar-tear-stood{border:1px solid}}
`;

export interface CalendarDay {
  /** The day of the week, such as “Monday”. */
  weekday: string;
  /** The number on the sheet. */
  date: number;
  value: number;
}

export interface CalendarTearProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One sheet per day, the first one on top of the pad. */
  days: readonly CalendarDay[];
  /** What a value counts. */
  unit: string;
  /** How many days are already torn off at first. */
  torn?: number;
}

/** A day calendar as a column chart. Each tear drops the top sheet into a row beside the others, and their inked heights build the trend. */
export function CalendarTear({ label, days, unit, torn = 0, className, ...props }: CalendarTearProps) {
  const [count, setCount] = useState(torn);
  const flown = useRef(torn);
  const pad = useRef<HTMLButtonElement>(null);
  const fly = useRef<HTMLSpanElement>(null);
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const most = Math.max(1, ...days.map(({ value }) => value));
  const all = count >= days.length;
  const top = days[Math.min(count, days.length - 1)];
  const gone = days[count - 1];

  useLayoutEffect(() => {
    const before = flown.current;
    flown.current = count;
    const slot = slots.current[count - 1];
    const sheet = fly.current;
    if (count !== before + 1 || !slot || !sheet || !pad.current) return;
    const from = pad.current.getBoundingClientRect();
    const to = slot.getBoundingClientRect();
    const x = to.left + to.width / 2 - (from.left + from.width / 2);
    const y = to.top + to.height / 2 - (from.top + from.height / 2);
    const land = to.height / from.height;
    const teeth = (depth: number): string => `polygon(0 ${depth}px, ${Array.from({ length: 11 }, (_, index) => `${(index + 1) * 8.33}% ${index % 2 ? depth : 0}px`).join(', ')}, 100% ${depth}px, 100% 100%, 0 100%)`;
    const [torn0, rip] = [teeth(0), teeth(7)];
    // First it is pulled at the foot while the top still holds, then it rips free, turns edge on and drops into its place.
    animate(
      sheet,
      {
        visibility: ['visible', 'visible', 'visible', 'visible', 'visible'],
        translate: ['0 0', '0 16px', '34px 6px', `${x * 0.75}px ${y * 0.35}px`, `${x}px ${y}px`],
        scale: ['1 1', '1 1.1', '1 1', `${land * 1.2}`, `${land}`],
        rotate: ['0deg', '0deg', '15deg', '-10deg', '0deg'],
        transform: ['rotateY(0deg)', 'rotateY(0deg)', 'rotateY(0deg)', 'rotateY(48deg)', 'rotateY(68deg)'],
        // The straight top edge only tears once the pull has had its way.
        clipPath: [torn0, torn0, rip, rip, rip],
        offset: [0, 0.22, 0.36, 0.7, 1],
      },
      { duration: 820, easing: 'cubic-bezier(.4,.1,.3,1)' },
    );
    animate(slot.firstElementChild, { opacity: [0, 0, 1], scale: ['.6 1', '.6 1', '1 1'] }, { duration: 900, fill: 'backwards' });
    animate(slot.querySelector('i'), { clipPath: ['inset(100% 0 0)', 'inset(0)'] }, { delay: 780, spring: 'loose', fill: 'backwards' });
    animate(slot, { translate: ['0 0', '0 0', '0 4px', '0 0'] }, { duration: 1100 });
  }, [count]);

  const face = (day: CalendarDay) => (
    <>
      <small>{day.weekday}</small>
      <strong>{day.date}</strong>
      <span className="sp-calendar-tear-count">{`${day.value} ${unit}`}</span>
      <i className="sp-calendar-tear-ink" />
    </>
  );

  return (
    <>
      <Style name="calendar-tear">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-calendar-tear', className)}>
        <button
          type="button"
          ref={pad}
          className="sp-calendar-tear-pad"
          onClick={() => setCount(all ? 0 : count + 1)}
        >
          <span className="sp-calendar-tear-bind" />
          {/* The pad gets thinner as it is used. */}
          {Array.from({ length: Math.ceil(Math.max(0, days.length - count - 1) / 2) }, (_, index) => (
            <span key={index} className="sp-calendar-tear-leaf" style={vars({ '--n': index + 1 })} />
          )).reverse()}
          {all ? (
            <span className="sp-calendar-tear-sheet">
              <small>All torn off</small>
              <strong>{days.length}</strong>
              <span className="sp-calendar-tear-count" style={vars({ '--v': 0.4 })}>
                Start again
              </span>
            </span>
          ) : (
            top && (
              <span className="sp-calendar-tear-sheet" style={vars({ '--v': top.value / most })}>
                {face(top)}
              </span>
            )
          )}
          <span className="sp-sr">{all ? ', put the sheets back' : ', tear it off'}</span>
          <span ref={fly} className="sp-calendar-tear-sheet sp-calendar-tear-fly" aria-hidden="true" style={vars({ '--v': (gone?.value ?? 0) / most })}>
            {gone && face(gone)}
          </span>
        </button>
        <p className="sp-calendar-tear-note" role="status">
          {gone ? `${gone.weekday} ${gone.date}: ${gone.value} ${unit}` : 'Tear off the first day'}
        </p>
        <div className="sp-calendar-tear-shelf" style={vars({ '--of': days.length })} aria-hidden="true">
          {days.map((day, index) => (
            <span key={day.date} className="sp-calendar-tear-slot" ref={(element) => void (slots.current[index] = element)}>
              {index >= count ? (
                <span className="sp-calendar-tear-due">{day.date}</span>
              ) : (
                <span className="sp-calendar-tear-stood" style={vars({ '--v': day.value / most })}>
                  <b>{day.date}</b>
                  <span className="sp-calendar-tear-count">{day.value}</span>
                  <i className="sp-calendar-tear-ink" />
                </span>
              )}
            </span>
          ))}
        </div>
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
              {days.map((day) => (
                <tr key={day.date}>
                  <th scope="row">{`${day.weekday} ${day.date}`}</th>
                  <td>{day.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
