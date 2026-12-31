'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** How far the tines are apart at each moment: a swing that dies away. Every other step is the other side. */
const ring = (side: number): string =>
  Array.from({ length: 33 }, (_, i) => {
    const share = i / 32;
    const swing = i === 32 ? 0 : (i % 2 ? -1 : 1) * 11 * Math.exp(-share * 3);
    return `${(share * 100).toFixed(2)}%{rotate:${(swing * side).toFixed(2)}deg}`;
  }).join('');

const css = `
.sp-tuning-fork-remind{display:inline-flex;align-items:center;gap:14px;height:76px;padding:0;padding-inline:30px 24px;border-radius:16px;background:var(--sp-card);border:1px solid transparent;box-shadow:inset 0 0 0 1.5px var(--sp-edge);font-size:18px;font-weight:700;white-space:nowrap;transition:scale var(--sp-press)}
.sp-tuning-fork-remind:active{scale:.97}
.sp-tuning-fork-remind[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--sp-tone)}
.sp-tuning-fork-remind svg{overflow:visible;fill:none;stroke-linecap:round;stroke-linejoin:round}
.sp-tuning-fork-remind:dir(rtl) svg{scale:-1 1}
.sp-tuning-fork-remind-fork{stroke:var(--sp-ink);stroke-width:4}
.sp-tuning-fork-remind[aria-pressed=true] .sp-tuning-fork-remind-fork{stroke:var(--sp-tone)}
.sp-tuning-fork-remind-tine{transform-origin:20px 36px}
.sp-tuning-fork-remind-ghost{transform-origin:20px 36px;opacity:0}
.sp-tuning-fork-remind-mallet{transform-origin:-12px 40px;opacity:0;rotate:-40deg}
.sp-tuning-fork-remind-wave{stroke:var(--sp-tone);stroke-width:2.500;opacity:0;transform-origin:20px 18px}
.sp-tuning-fork-remind[data-struck] .sp-tuning-fork-remind-mallet{animation:sp-tuning-fork-remind-strike 460ms both}
.sp-tuning-fork-remind[data-struck] .sp-tuning-fork-remind-tine[data-side='-1']{animation:sp-tuning-fork-remind-low 2200ms linear 90ms}
.sp-tuning-fork-remind[data-struck] .sp-tuning-fork-remind-tine[data-side='1']{animation:sp-tuning-fork-remind-high 2200ms linear 90ms}
.sp-tuning-fork-remind[data-struck] .sp-tuning-fork-remind-ghost{animation:sp-tuning-fork-remind-fade 2200ms cubic-bezier(.2,.6,.4,1) 90ms both}
.sp-tuning-fork-remind[data-struck] .sp-tuning-fork-remind-wave{animation:sp-tuning-fork-remind-wave 900ms var(--sp-out) calc(90ms + var(--i)*260ms) both}
@keyframes sp-tuning-fork-remind-low{${ring(-1)}}
@keyframes sp-tuning-fork-remind-high{${ring(1)}}
@keyframes sp-tuning-fork-remind-fade{0%{opacity:.55;scale:1.14 1}100%{opacity:0;scale:1 1}}
@keyframes sp-tuning-fork-remind-strike{0%{opacity:1;rotate:-38deg;animation-timing-function:cubic-bezier(.6,0,.9,.5)}20%{opacity:1;rotate:4deg;animation-timing-function:var(--sp-out)}60%{opacity:1;rotate:-30deg}100%{opacity:0;rotate:-36deg}}
@keyframes sp-tuning-fork-remind-wave{0%{opacity:calc(1 - var(--i)*.25);scale:.6}100%{opacity:0;scale:1.8}}
@media (prefers-reduced-motion:reduce){.sp-tuning-fork-remind{transition:none}.sp-tuning-fork-remind[data-struck] :is(.sp-tuning-fork-remind-mallet,.sp-tuning-fork-remind-tine,.sp-tuning-fork-remind-ghost,.sp-tuning-fork-remind-wave){animation:none}}
@media (forced-colors:active){.sp-tuning-fork-remind{border-color:ButtonText}.sp-tuning-fork-remind[aria-pressed=true]{border-color:Highlight}.sp-tuning-fork-remind-fork{stroke:ButtonText}}
`;

export interface TuningForkRemindProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What it says before. */
  label?: string;
  /** What it says once the reminder is set. */
  set?: string;
  /** Called with whether a reminder is set now. */
  onRemindChange?: (on: boolean) => void;
}

/**
 * A reminder button with a tuning fork. Setting it strikes the fork, whose
 * tines blur apart and ring slowly down to stillness.
 */
export function TuningForkRemind({ label = 'Remind me', set = 'Reminder set', onRemindChange, onClick, className, type = 'button', ...props }: TuningForkRemindProps) {
  const [on, setOn] = useState(false);
  const tine = (side: number, ghost = false) => (
    <path key={`${side}${ghost}`} className={`sp-tuning-fork-remind-${ghost ? 'ghost' : 'tine'}`} data-side={side} d={`M20 36C${20 + side * 7} 36 ${20 + side * 8} 32 ${20 + side * 8} 26V2`} style={ghost ? { rotate: `${side * 11}deg` } : undefined} />
  );

  return (
    <>
      <Style name="tuning-fork-remind">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-tuning-fork-remind', className)}
        aria-pressed={on}
        data-struck={on || undefined}
        onClick={(event) => {
          onClick?.(event);
          setOn(!on);
          onRemindChange?.(!on);
        }}
      >
        <svg width="40" height="58" viewBox="0 0 40 58" aria-hidden="true">
          <g className="sp-tuning-fork-remind-fork">
            {[-1, 1].map((side) => tine(side, true))}
            {[-1, 1].map((side) => tine(side))}
            <path d="M20 36V52" />
            <circle cx="20" cy="55" r="2.500" />
          </g>
          {[0, 1, 2].map((i) => (
            <path key={i} className="sp-tuning-fork-remind-wave" d="M4 6Q-4 18 4 30M36 6Q44 18 36 30" style={{ ['--i' as string]: i }} />
          ))}
          <g className="sp-tuning-fork-remind-mallet">
            <path d="M-12 40L6 17" stroke="var(--sp-ink)" strokeWidth="3" />
            <circle cx="7" cy="15" r="5.500" fill="var(--sp-ink)" />
          </g>
        </svg>
        {on ? set : label}
      </button>
    </>
  );
}
