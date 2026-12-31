'use client';

import { useId, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a day runs left to right, like a clock face unrolled
const css = `
.sp-comb-daylight{display:grid;gap:10px;width:min(100%,340px);color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-comb-daylight svg{width:100%;height:auto;border-radius:14px;direction:ltr}
.sp-comb-daylight-sky{fill:light-dark(oklch(.9 .1 85),oklch(.88 .12 85))}
.sp-comb-daylight-glare{fill:#fff}
.sp-comb-daylight-wall{fill:var(--sp-card)}
.sp-comb-daylight-row{translate:0 var(--from);transition:translate 620ms cubic-bezier(.6,0,.25,1) var(--delay)}
.sp-comb-daylight-comb{fill:oklch(.24 .03 265)}
.sp-comb-daylight-name{fill:#fff;font-size:12px;font-weight:650;transition:opacity 200ms var(--delay)}
.sp-comb-daylight[data-together] .sp-comb-daylight-row{translate:0 var(--to);transition:translate var(--sp-settle) var(--delay)}
.sp-comb-daylight[data-together] .sp-comb-daylight-name{opacity:0;transition:opacity 160ms}
.sp-comb-daylight-ray{fill:light-dark(oklch(.83 .14 80),oklch(.86 .13 85));opacity:0;transform-box:fill-box;transform-origin:50% 0;scale:1 0;transition:opacity 150ms,scale 200ms}
.sp-comb-daylight[data-together] .sp-comb-daylight-ray{opacity:var(--o);scale:1 1;transition:opacity 300ms calc(520ms + var(--i)*130ms),scale 700ms var(--sp-out) calc(520ms + var(--i)*130ms)}
.sp-comb-daylight-hour{fill:var(--sp-quiet);font-size:12px;text-anchor:middle}
.sp-comb-daylight-free{fill:var(--sp-ink);font-size:13px;font-weight:700;text-anchor:middle;opacity:0;transition:opacity 150ms}
.sp-comb-daylight-free rect{fill:var(--sp-card);stroke:var(--sp-line)}
.sp-comb-daylight[data-together] .sp-comb-daylight-free{opacity:1;transition:opacity 300ms calc(800ms + var(--i)*130ms)}
.sp-comb-daylight-say{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px;line-height:1.4}
.sp-comb-daylight button{flex:none;min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;transition:scale var(--sp-press)}
.sp-comb-daylight button:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-comb-daylight .sp-comb-daylight-row{transition:none}.sp-comb-daylight .sp-comb-daylight-ray{scale:1 1;transition:opacity 200ms}}
@media (forced-colors:active){.sp-comb-daylight-comb{fill:CanvasText}.sp-comb-daylight-name{fill:Canvas}.sp-comb-daylight-sky,.sp-comb-daylight-ray{fill:Highlight}}
`;

export interface CombDaylightProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Each person and their meetings, as hours of the day: `[9, 10.5]` is 09:00 to 10:30. */
  people: readonly { name: string; meetings: readonly (readonly [from: number, to: number])[] }[];
  /** First and last hour of the working day. */
  hours?: readonly [first: number, last: number];
}

const WIDTH = 340;
const PAD = 14;
const SPINE = 18;
const TOOTH = 36;
const ROW = SPINE + TOOTH + 8;

const time = (hour: number): string => `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`;

/** The hours nobody has a meeting. */
function free(people: CombDaylightProps['people'], first: number, last: number): [number, number][] {
  const busy = people.flatMap(({ meetings }) => meetings).toSorted((a, b) => a[0] - b[0]);
  const gaps: [number, number][] = [];
  let from = first;
  for (const [start, end] of busy) {
    if (start > from) gaps.push([from, Math.min(start, last)]);
    from = Math.max(from, end);
  }
  if (from < last) gaps.push([from, last]);
  return gaps;
}

/** Each day is a comb whose teeth are meetings. Slide them over one another and light falls through only where everyone is free. */
export function CombDaylight({ people, hours = [8, 17], className, ...props }: CombDaylightProps) {
  const [together, setTogether] = useState(false);
  const id = useId().replace(/[^\w-]/g, '');
  const [first, last] = hours;
  const x = (hour: number): number => PAD + ((hour - first) / (last - first)) * (WIDTH - PAD * 2);
  const stack = people.length * ROW;
  const height = stack + 44;
  const merged = Math.round((stack - ROW) * 0.3);
  const gaps = free(people, first, last);
  const bottom = merged + SPINE + TOOTH;
  const words = gaps.map(([from, to]) => `${time(from)} to ${time(to)}`);

  return (
    <>
      <Style name="comb-daylight">{css}</Style>
      <div {...props} className={classes('sp sp-comb-daylight', className)} data-together={together || undefined}>
        <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={`Days of ${people.map(({ name }) => name).join(', ')}. Everyone is free ${words.join(', ') || 'at no time'}.`}>
          <clipPath id={`${id}-frame`}>
            <rect width={WIDTH} height={height} rx="14" />
          </clipPath>
          <g clipPath={`url(#${id}-frame)`}>
            <rect className="sp-comb-daylight-wall" width={WIDTH} height={height} />
            {/* The window: whatever no comb covers, you see daylight through. */}
            <rect className="sp-comb-daylight-sky" x={PAD} width={WIDTH - PAD * 2} height={together ? bottom : stack} style={{ transition: 'height 500ms cubic-bezier(.6,0,.25,1)' }} />
            {gaps.map(([from, to], index) => (
              <g key={from}>
                <linearGradient id={`${id}-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--sp-2)" stopOpacity=".75" />
                  <stop offset="1" stopColor="var(--sp-2)" stopOpacity="0" />
                </linearGradient>
                <path className="sp-comb-daylight-ray" style={vars({ '--i': index, '--o': 1 })} fill={`url(#${id}-${index})`} d={`M${x(from)} ${bottom}H${x(to)}L${x(to) + 14} ${height - 34}H${x(from) - 14}Z`} />
              </g>
            ))}
            {/* Each on a slip of its own, over every beam, so the hours are never read against the light. */}
            {gaps.map(([from, to], index) => (
                <g key={from} className="sp-comb-daylight-free" style={vars({ '--i': index })} transform={`translate(${Math.min(WIDTH - 48, Math.max(48, (x(from) + x(to)) / 2))} ${bottom + 30 + (index % 2) * 26})`}>
                  <rect x="-43" y="-11" width="86" height="22" rx="6" />
                  <text y="4.5">{`${time(from)}–${time(to)}`}</text>
                </g>
            ))}
            {people.map((person, row) => (
              <g key={person.name} className="sp-comb-daylight-row" style={vars({ '--from': `${row * ROW}px`, '--to': `${merged}px`, '--delay': `${row * 60}ms` })}>
                <rect className="sp-comb-daylight-comb" x={PAD - 2} width={WIDTH - PAD * 2 + 4} height={SPINE} rx="5" />
                {person.meetings.map(([from, to]) => (
                  <path key={from} className="sp-comb-daylight-comb" d={`M${x(from)} ${SPINE - 4}H${x(to)}v${TOOTH}q0 4-4 4H${x(from) + 4}q-4 0-4-4Z`} />
                ))}
                <text className="sp-comb-daylight-name" x={PAD + 5} y="13">
                  {person.name}
                </text>
              </g>
            ))}
            {Array.from({ length: last - first + 1 }, (_, index) =>
              index % 3 ? null : (
                <text key={index} className="sp-comb-daylight-hour" x={Math.min(WIDTH - 20, Math.max(20, x(first + index)))} y={height - 10}>
                  {time(first + index)}
                </text>
              ),
            )}
          </g>
        </svg>
        <div className="sp-comb-daylight-say">
          <span role="status">{together ? (gaps.length ? `Everyone is free ${words.join(' and ')}.` : 'No hour is free for everyone.') : `Is there an hour that suits all ${people.length}?`}</span>
          <button type="button" aria-pressed={together} onClick={() => setTogether(!together)}>
            {together ? 'Pull apart' : 'Find a time'}
          </button>
        </div>
      </div>
    </>
  );
}
