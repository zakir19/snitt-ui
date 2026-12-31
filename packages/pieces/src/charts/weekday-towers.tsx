'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { useSize } from '../kit/live.ts';
import { formatNumber } from '../kit/scale.ts';
import { animate } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a week runs from left to right in this calendar
const css = `
.sp-weekday-towers{display:grid;gap:10px;width:100%;color:var(--sp-ink);font-variant-numeric:tabular-nums;direction:ltr}
.sp-weekday-towers-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
.sp-weekday-towers-note{font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-weekday-towers-note b{display:block;font-size:20px;line-height:1.3;color:var(--sp-ink)}
.sp-weekday-towers-button{min-height:44px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-weekday-towers-button:active{scale:.96}
.sp-weekday-towers-stage{position:relative}
.sp-weekday-towers-brick{position:absolute;top:0;left:0;display:grid;place-items:center;width:calc(var(--cell) - 4px);height:var(--h);border-radius:5px;background:color-mix(in oklab,var(--sp-1) var(--share),var(--sp-card));border:1.5px solid var(--sp-1);font-size:13px;font-weight:700;line-height:1;translate:var(--x) var(--y)}
.sp-weekday-towers-brick small{position:absolute;top:3px;left:4px;font-size:12px;font-weight:400}
.sp-weekday-towers-brick[data-top]::before,.sp-weekday-towers-brick[data-top]::after{content:'';position:absolute;bottom:100%;width:24%;height:5px;border-radius:3px 3px 0 0;background:var(--sp-1);left:18%;animation:sp-weekday-towers-stud var(--sp-pop) 700ms both}
.sp-weekday-towers-brick[data-top]::after{left:58%}
.sp-weekday-towers-total{position:absolute;top:0;left:0;width:var(--cell);text-align:center;font-size:13px;font-weight:750;translate:var(--x) var(--y);animation:sp-weekday-towers-up 300ms 640ms both}
.sp-weekday-towers-names{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:3px solid var(--sp-ink);padding-top:5px;text-align:center;font-size:12px;color:var(--sp-quiet)}
@keyframes sp-weekday-towers-stud{from{scale:1 0;translate:0 5px}}
@keyframes sp-weekday-towers-up{from{opacity:0;translate:var(--x) calc(var(--y) + 8px)}}
@media (prefers-reduced-motion:reduce){.sp-weekday-towers-button{transition:none}.sp-weekday-towers-brick::before,.sp-weekday-towers-brick::after,.sp-weekday-towers-total{animation:none!important}}
@media (forced-colors:active){.sp-weekday-towers-brick{border-color:CanvasText}}
`;

export interface WeekdayTowersProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One value per day of a month, the first day first. */
  values: readonly number[];
  /** The weekday of the first day, 0 for Monday. */
  firstDay?: number;
  /** What a value counts. */
  unit: string;
}

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const NAMES = WEEK.map((day) => day.slice(0, 3));
const ROW = 44;
const TALL = 250;

/** A month whose days hop out of the calendar and stack into seven towers by weekday. Each block grows as tall as its day was, so the towers can be compared. */
export function WeekdayTowers({ label, values, firstDay = 0, unit, className, ...props }: WeekdayTowersProps) {
  const [stacked, setStacked] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const bricks = useRef<(HTMLSpanElement | null)[]>([]);
  const was = useRef<{ x: number; y: number; h: number }[]>([]);
  const { width } = useSize(stage, { width: 320, height: TALL });
  const cell = width / 7;
  const weekday = (i: number): number => (firstDay + i) % 7;
  const totals = NAMES.map((_, day) => values.reduce((sum, value, i) => (weekday(i) === day ? sum + value : sum), 0));
  const counts = NAMES.map((_, day) => values.filter((_, i) => weekday(i) === day).length);
  const scale = (TALL - 28) / Math.max(1, ...totals);
  const weeks = Math.ceil((firstDay + values.length) / 7);
  const most = Math.max(1, ...values);
  const best = totals.indexOf(Math.max(...totals));

  const below = (i: number): number => values.slice(0, i).reduce((sum, value, other) => (weekday(other) === weekday(i) ? sum + value : sum), 0);
  const places = values.map((value, i) => {
    const x = weekday(i) * cell + 2;
    if (!stacked) return { x, y: TALL - (weeks - Math.floor((firstDay + i) / 7)) * ROW, h: ROW - 4 };
    const h = value * scale - 1;
    return { x, y: TALL - below(i) * scale - h - 1, h };
  });

  useLayoutEffect(() => {
    const before = was.current;
    was.current = places;
    places.forEach((to, i) => {
      const from = before[i];
      if (!from || (Math.abs(from.y - to.y) < 1 && Math.abs(from.h - to.h) < 1) || Math.abs(from.x - to.x) > cell / 2) return;
      // Up out of its place, over, and down. The lowest blocks of a tower leave first.
      const apex = Math.min(from.y, to.y) - 26;
      animate(
        bricks.current[i],
        {
          translate: [`${from.x}px ${from.y}px`, `${to.x}px ${apex}px`, `${to.x}px ${to.y}px`, `${to.x}px ${to.y - 5}px`, `${to.x}px ${to.y}px`],
          height: [`${from.h}px`, `${to.h}px`, `${to.h}px`, `${to.h}px`, `${to.h}px`],
          offset: [0, 0.45, 0.78, 0.89, 1],
        },
        { duration: 520, delay: (stacked ? i : values.length - 1 - i) * 14 + weekday(i) * 10, easing: 'cubic-bezier(.45,0,.4,1)', fill: 'backwards' },
      );
    });
    // Only the change of layout moves things. With every place in the list it would run on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stacked, width]);

  return (
    <>
      <Style name="weekday-towers">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-weekday-towers', className)}>
        <div className="sp-weekday-towers-bar">
          <p className="sp-weekday-towers-note" role="status">
            <b>{stacked ? `${WEEK[best]}s are busiest` : `${formatNumber(totals.reduce((sum, value) => sum + value, 0))} ${unit}`}</b>
            {stacked ? `${formatNumber(totals[best] ?? 0)} ${unit} over ${counts[best]} days` : 'in the month, day by day'}
          </p>
          <button type="button" className="sp-weekday-towers-button" onClick={() => setStacked(!stacked)}>
            {stacked ? 'Back to the month' : 'Stack by weekday'}
          </button>
        </div>
        <div className="sp-weekday-towers-stage" ref={stage} style={{ height: TALL, ...vars({ '--cell': `${cell}px` }) }} aria-hidden="true">
          {values.map((value, i) => {
            const place = places[i] ?? { x: 0, y: 0, h: 0 };
            return (
              <span
                key={i}
                ref={(element) => void (bricks.current[i] = element)}
                className="sp-weekday-towers-brick"
                data-top={(stacked && i + 7 >= values.length) || undefined}
                style={vars({ '--x': `${place.x}px`, '--y': `${place.y}px`, '--h': `${place.h}px`, '--share': `${Math.round(8 + (value / most) * 32)}%` })}
              >
                {!stacked && <small>{i + 1}</small>}
                <span style={{ paddingTop: stacked ? 0 : 12 }}>{value}</span>
              </span>
            );
          })}
          {stacked &&
            totals.map((total, day) => (
              <span key={day} className="sp-weekday-towers-total" style={vars({ '--x': `${day * cell}px`, '--y': `${TALL - total * scale - 25}px` })}>
                {formatNumber(total)}
              </span>
            ))}
        </div>
        <div className="sp-weekday-towers-names" aria-hidden="true">
          {NAMES.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Weekday</th>
                <th scope="col">Days</th>
                <th scope="col">{`Total ${unit}`}</th>
              </tr>
            </thead>
            <tbody>
              {NAMES.map((name, day) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{values.filter((_, i) => weekday(i) === day).join(', ')}</td>
                  <td>{totals[day]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
