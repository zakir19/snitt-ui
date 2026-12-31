'use client';

import { useRef, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

const CELL = 7;
/** Middle of a day in the grid, counted from 1, with the month starting on the first column. */
const spot = (day: number): [number, number] => [11 + ((day - 1) % 7) * CELL, 25 + Math.floor((day - 1) / 7) * CELL];
const at = ([x, y]: [number, number], lift = 0): string => `${x}px ${y - lift}px`;

const css = `
.sp-hopscotch-calendar{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:18%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-hopscotch-calendar:active{scale:.96}
.sp-hopscotch-calendar svg{width:88%;height:88%;overflow:visible}
[dir=rtl] .sp-hopscotch-calendar svg{scale:-1 1}
.sp-hopscotch-calendar-leaf{fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.sp-hopscotch-calendar-day{fill:var(--sp-edge);opacity:.55}
.sp-hopscotch-calendar-day[data-past]{fill:currentColor;opacity:1}
.sp-hopscotch-calendar-mark{fill:var(--sp-tone)}
.sp-hopscotch-calendar-ring{fill:none;stroke:var(--sp-tone);stroke-width:1;opacity:0}
@media (prefers-reduced-motion:reduce){.sp-hopscotch-calendar{transition:none}}
@media (forced-colors:active){.sp-hopscotch-calendar-mark{fill:Highlight}}
`;

export interface HopscotchCalendarProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** Day of the month the marker lands on, 1 to 35. */
  today?: number;
}

/** How long the marker takes to get back to the first of the month. */
const LEAD = 260;

/** A calendar where a marker hops from the first of the month to today, one square at a time. */
export function HopscotchCalendar({ size = 48, label = 'Calendar', today = 18, onPointerEnter, onPointerLeave, onFocus, onClick, className, style, ...props }: HopscotchCalendarProps) {
  const mark = useRef<SVGGElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const days = useRef<SVGGElement>(null);
  const running = useRef<Animation[]>([]);
  const last = Math.max(1, Math.min(35, Math.round(today)));

  const hop = (): void => {
    const square = mark.current;
    if (!square || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (running.current.some((one) => one.playState === 'running')) return;
    // First one long leap back to the start, so the marker never just appears there.
    const home: [number, number] = [(spot(1)[0] + spot(last)[0]) / 2, (spot(1)[1] + spot(last)[1]) / 2];
    const steps: { time: number; frame: Keyframe }[] = [
      { time: 0, frame: { translate: at(spot(last)), scale: '1.2 .75', rotate: '0deg' } },
      { time: LEAD / 2, frame: { translate: at(home, 14), scale: '.9 1.15', rotate: '180deg' } },
      { time: LEAD, frame: { translate: at(spot(1)), scale: '1', rotate: '360deg' } },
      { time: LEAD + 1, frame: { translate: at(spot(1)), scale: '1', rotate: '0deg' } },
    ];
    const landed: number[] = [LEAD];
    let time = LEAD + 110;
    steps.push({ time, frame: { translate: at(spot(1)), scale: '1.25 .7', rotate: '0deg' } });
    for (let day = 2; day <= last; day += 1) {
      const from = spot(day - 1);
      const to = spot(day);
      // The end of a row is a longer leap back, with a full turn in the air.
      const turn = to[1] !== from[1];
      // It gets into its stride, then takes care over the last hops.
      const length = turn ? 270 : last - day < 3 ? 135 + (3 - (last - day)) * 25 : day < 4 ? 130 : 95;
      const middle: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      steps.push({ time: time + length * 0.5, frame: { translate: at(middle, turn ? 11 : 6), scale: '.92 1.12', rotate: turn ? '-180deg' : '0deg' } });
      time += length;
      steps.push({ time, frame: { translate: at(to), scale: day === last ? '1.7 .45' : '1.2 .78', rotate: turn ? '-360deg' : '0deg' } });
      // The turn is done; start the next hop from upright.
      if (turn) steps.push({ time: time + 1, frame: { translate: at(to), scale: '1.2 .78', rotate: '0deg' } });
      landed[day - 1] = time;
    }
    const end = time + 420;
    steps.push({ time: time + 130, frame: { translate: at(spot(last), 3.5), scale: '.82 1.22', rotate: '0deg' } });
    steps.push({ time: time + 260, frame: { translate: at(spot(last)), scale: '1.14 .86', rotate: '0deg' } });
    steps.push({ time: end, frame: { translate: at(spot(last)), scale: '1', rotate: '0deg' } });
    running.current = [
      square.animate(steps.map((step) => ({ ...step.frame, offset: Math.min(1, step.time / end) })), { duration: end }),
      ...(ring.current ? [ring.current.animate([{ opacity: 1, scale: '.4' }, { opacity: 0, scale: '1.9' }], { delay: time, duration: 500, easing: 'ease-out' })] : []),
      // Each day darkens as the marker leaves it.
      ...Array.from(days.current?.children ?? []).slice(0, last).map((day, index) => day.animate([{ fill: 'var(--sp-edge)', opacity: 0.55 }, { fill: 'var(--sp-edge)', opacity: 0.55 }], { delay: LEAD, duration: (landed[index] ?? LEAD) - LEAD + 40 })),
    ];
  };
  // Looking away does not stop it, it just hurries home.
  const hurry = (): void => running.current.forEach((one) => one.updatePlaybackRate(3.5));

  return (
    <>
      <Style name="hopscotch-calendar">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={label}
        className={classes('sp sp-hopscotch-calendar', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          hop();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          hurry();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          hop();
        }}
        onClick={(event) => {
          onClick?.(event);
          hop();
        }}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <g className="sp-hopscotch-calendar-leaf">
            <rect x="5" y="9" width="54" height="51" rx="8" />
            <path d="M5 19h54M19 4v10M45 4v10" />
          </g>
          <g ref={days}>
            {Array.from({ length: 35 }, (_, index) => {
              const [x, y] = spot(index + 1);
              return <rect key={index} className="sp-hopscotch-calendar-day" data-past={index + 1 < last || undefined} x={x - 1.8} y={y - 1.8} width="3.6" height="3.6" rx="1.2" />;
            })}
          </g>
          <circle ref={ring} className="sp-hopscotch-calendar-ring" cx={spot(last)[0]} cy={spot(last)[1]} r="5" style={{ transformOrigin: `${spot(last)[0]}px ${spot(last)[1]}px` }} />
          <g ref={mark} style={{ translate: at(spot(last)), transformBox: 'view-box', transformOrigin: '0 0' }}>
            <rect className="sp-hopscotch-calendar-mark" x="-4" y="-4" width="8" height="8" rx="2.4" />
          </g>
        </svg>
      </button>
    </>
  );
}
