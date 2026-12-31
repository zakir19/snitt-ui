'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-postmarked-events{width:100%;margin:0;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-postmarked-events-title{margin:0 0 6px;font-size:15px;font-weight:700}
.sp-postmarked-events-sheet{position:relative;margin:0;padding:0 0 22px;list-style:none}
.sp-postmarked-events-months{position:absolute;inset-block:0;inset-inline:36px 8px;pointer-events:none}
.sp-postmarked-events-months span{position:absolute;inset-block:0;width:0;border-inline-start:1px dashed var(--sp-line);margin-bottom:20px}
.sp-postmarked-events-months span::after{content:attr(data-name);position:absolute;top:100%;margin-top:4px;translate:-50% 0;font-size:12px;color:var(--sp-quiet)}
[dir=rtl] .sp-postmarked-events-months span::after{translate:50% 0}
.sp-postmarked-events-row{position:relative;height:92px}
.sp-postmarked-events-name{display:flex;gap:6px;position:absolute;top:0;inset-inline-start:calc(var(--s)*(100% - 80px));white-space:nowrap;font-size:13px;font-weight:600;line-height:18px;background:var(--sp-paper);padding-inline-end:6px}
.sp-postmarked-events-name small{font-size:12px;font-weight:400;color:var(--sp-quiet)}
.sp-postmarked-events-mark{position:absolute;top:20px;inset-inline-start:calc(var(--s)*(100% - 44px));width:72px;height:72px;border-radius:50%;z-index:1;color:var(--sp-tone-ink);transition:scale var(--sp-press)}
.sp-postmarked-events-mark:active{scale:.94}
.sp-postmarked-events-mark:not([data-franked]){top:30px;width:52px;height:52px;margin-inline-start:10px;border:1.5px dashed var(--sp-edge);background:var(--sp-card);color:var(--sp-ink);font-size:13px;font-weight:700}
.sp-postmarked-events-mark:not([data-franked]):hover{border-color:var(--sp-tone);border-style:solid}
.sp-postmarked-events-ink{position:absolute;top:20px;inset-inline-start:calc(var(--s)*(100% - 44px));width:72px;height:72px;rotate:var(--r);fill:currentColor;color:var(--sp-tone-ink);z-index:1;pointer-events:none}
.sp-postmarked-events-ink circle{fill:none;stroke:currentColor}
.sp-postmarked-events-ink text{font-weight:700;direction:ltr}
.sp-postmarked-events-waves{position:absolute;top:38px;inset-inline-start:calc(var(--s)*(100% - 44px) + 66px);width:max(0px,calc((var(--e) - var(--s))*(100% - 44px) - 30px));height:36px;color:var(--sp-tone-ink);clip-path:inset(0 100% 0 0);transition:clip-path 160ms}
[dir=rtl] .sp-postmarked-events-waves{clip-path:inset(0 0 0 100%)}
[data-franked]~.sp-postmarked-events-waves{clip-path:inset(0);transition:clip-path 620ms var(--sp-out) 170ms}
.sp-postmarked-events-waves svg{width:100%;height:36px;overflow:hidden;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.sp-postmarked-events-end{position:absolute;top:36px;bottom:14px;inset-inline-start:calc(var(--e)*(100% - 44px) + 36px);width:2px;background:var(--sp-tone-ink);opacity:0;transition:opacity 160ms}
[data-franked]~.sp-postmarked-events-end{opacity:1;transition-delay:600ms}
@media (prefers-reduced-motion:reduce){.sp-postmarked-events-mark,.sp-postmarked-events-waves{transition:none!important}}
@media (forced-colors:active){.sp-postmarked-events-end{background:CanvasText}}
`;

export interface Posted {
  name: string;
  /** First and last day, as ISO dates in the same year. */
  from: string;
  to: string;
}

export interface PostmarkedEventsProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the sheet shows. */
  label: string;
  /** The events, each with its period. */
  events: readonly Posted[];
  /** Written around the rim of every postmark. */
  office?: string;
  /** How many of the last events arrive already stamped. */
  franked?: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** How far into its year a date lies, from 0 to 1. */
const along = (date: string): number => {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / (365 * 86_400_000);
};
const short = (date: string): string => `${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
/** A wavy cancel line, longer than any sheet. The drawing cuts it off. */
const wave = (y: number): string => `M2 ${y}q6-5 12 0${'t12 0'.repeat(60)}`;

/** Press a date and it is franked onto the line: a postmark with the day in its ring, and cancel waves as long as the event lasted. */
export function PostmarkedEvents({ label, events, office = 'Nordlund post', franked = 2, className, ...props }: PostmarkedEventsProps) {
  const [stamped, setStamped] = useState<ReadonlySet<string>>(() => new Set(events.slice(events.length - franked).map(({ name }) => name)));
  const marks = useRef(new Map<string, SVGSVGElement>());
  const id = useId();

  const frank = (name: string): void => {
    setStamped((old) => new Set(old).add(name));
    // The stamp comes down large, presses a little past its size and lifts.
    animate(marks.current.get(name), { scale: ['1.7', '0.92', '1'], opacity: [0, 1, 1], offset: [0, 0.65, 1] }, { duration: 280, easing: 'cubic-bezier(.45,0,.6,1)' });
  };

  return (
    <>
      <Style name="postmarked-events">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-postmarked-events', className)}>
        <p className="sp-postmarked-events-title">{label}</p>
        <ol className="sp-postmarked-events-sheet">
          <li className="sp-postmarked-events-months" aria-hidden="true">
            {MONTHS.map((month, index) => (index % 3 ? null : <span key={month} data-name={month} style={{ insetInlineStart: `${(index / 12) * 100}%` }} />))}
          </li>
          {events.map(({ name, from, to }, index) => {
            const on = stamped.has(name);
            return (
              <li key={name} className="sp-postmarked-events-row" style={vars({ '--s': along(from), '--e': along(to), '--r': `${((index * 37) % 17) - 9}deg` })}>
                <span className="sp-postmarked-events-name" style={along(from) > 0.55 ? { insetInlineStart: 'auto', insetInlineEnd: 0, paddingInline: '6px 0' } : undefined}>
                  {name}
                  <small>
                    <bdi dir="ltr">
                      {short(from)} to {short(to)}
                    </bdi>
                  </small>
                </span>
                <button
                  type="button"
                  className="sp-postmarked-events-mark"
                  data-franked={on || undefined}
                  aria-label={`Stamp ${name}, ${short(from)} to ${short(to)}`}
                  aria-pressed={on}
                  onClick={() => frank(name)}
                >
                  {on ? null : <bdi dir="ltr">{short(from)}</bdi>}
                </button>
                <svg
                  ref={(element) => {
                    if (element) marks.current.set(name, element);
                  }}
                  className="sp-postmarked-events-ink"
                  viewBox="0 0 72 72"
                  aria-hidden="true"
                  visibility={on ? undefined : 'hidden'}
                >
                  <circle cx="36" cy="36" r="34" strokeWidth="2.500" />
                  <circle cx="36" cy="36" r="22" strokeWidth="1.500" />
                  <path id={`${id}${index}`} d="M36 64a28 28 0 1 1 .1 0" fill="none" />
                  <text fontSize="8.500">
                    <textPath href={`#${id}${index}`} textLength="170" lengthAdjust="spacing">
                      {`${office} ✶ ${from.slice(0, 4)} ✶`}
                    </textPath>
                  </text>
                  <text x="36" y="36" textAnchor="middle" fontSize="19">
                    {Number(from.slice(8))}
                  </text>
                  <text x="36" y="49" textAnchor="middle" fontSize="12">
                    {MONTHS[Number(from.slice(5, 7)) - 1]}
                  </text>
                </svg>
                <span className="sp-postmarked-events-waves" aria-hidden="true">
                  <svg>
                    {[5, 14, 23, 32].map((y) => (
                      <path key={y} d={wave(y)} />
                    ))}
                  </svg>
                </span>
                <span className="sp-postmarked-events-end" aria-hidden="true" />
              </li>
            );
          })}
        </ol>
      </figure>
    </>
  );
}
