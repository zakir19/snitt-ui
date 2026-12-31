'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** The outline of the badge, full and crumpled, with the same points so that one can turn into the other. */
const FULL = '50% 0%,74% 5%,100% 12%,100% 34%,98% 58%,88% 78%,70% 91%,50% 100%,30% 91%,12% 78%,2% 58%,0% 34%,0% 12%,26% 5%';
const CRUMPLED = '47% 9%,68% 3%,88% 20%,81% 36%,95% 54%,76% 70%,70% 88%,49% 82%,33% 92%,23% 70%,5% 61%,17% 42%,8% 18%,32% 15%';
/** Each half of the old skin ends in the same torn line. */
const TEAR = '50% 0%,46% 14%,54% 27%,47% 42%,53% 58%,46% 72%,54% 86%,50% 100%';
const LEFT = `${TEAR},30% 91%,12% 78%,2% 58%,0% 34%,0% 12%,26% 5%`;
const RIGHT = `${TEAR},70% 91%,88% 78%,98% 58%,100% 34%,100% 12%,74% 5%`;

// lint-ok: physical - light crosses the badge one way, and the halves peel to their own sides
const css = `
.sp-badge-moult{position:relative;display:inline-block;width:144px;height:168px;perspective:500px;text-align:center}
.sp-badge-moult-badge,.sp-badge-moult-skin{position:absolute;inset:0;display:grid;place-content:center;gap:4px;padding:0 14px 16px;font-weight:800;font-size:19px;line-height:1.15}
.sp-badge-moult-badge{filter:drop-shadow(0 4px 6px #0000002b)}
.sp-badge-moult-face{position:absolute;inset:0;clip-path:polygon(${FULL});background:var(--sp-tone)}
.sp-badge-moult-face::after{content:'';position:absolute;inset:7px;clip-path:polygon(${FULL});background:none;box-shadow:inset 0 0 0 1px var(--sp-on-tone)}
.sp-badge-moult-rim{position:absolute;inset:8px;fill:none;stroke:var(--sp-on-tone);stroke-width:1.5;opacity:.6}
.sp-badge-moult-word{position:relative;color:var(--sp-on-tone);overflow-wrap:anywhere}
.sp-badge-moult-skin{color:var(--sp-ink);pointer-events:none}
.sp-badge-moult-skin i{position:absolute;inset:0;background:var(--sp-soft);box-shadow:inset 0 0 22px var(--sp-edge)}
.sp-badge-moult-skin span{position:relative;color:var(--sp-on-tone);animation:sp-badge-moult-leave .12s both}
.sp-badge-moult-skin i{animation:sp-badge-moult-dull .3s both}
.sp-badge-moult-creases{position:absolute;inset:0;width:100%;height:100%;opacity:0;fill:none;stroke-linecap:round}
.sp-badge-moult-sheen{position:absolute;inset:0;clip-path:polygon(${FULL});overflow:hidden}
.sp-badge-moult-sheen::after{content:'';position:absolute;top:-20%;bottom:-20%;left:0;width:34%;background:linear-gradient(90deg,transparent,#fff9,transparent);translate:-160% 0;rotate:16deg}
.sp-badge-moult[data-moulting] .sp-badge-moult-badge{animation:sp-badge-moult-climb 2.2s both}
.sp-badge-moult[data-moulting] .sp-badge-moult-face{animation:sp-badge-moult-harden 2.2s both}
.sp-badge-moult[data-moulting] .sp-badge-moult-word{animation:sp-badge-moult-ink 2.2s both}
.sp-badge-moult[data-moulting] .sp-badge-moult-creases{animation:sp-badge-moult-crease 2.2s both}
.sp-badge-moult[data-moulting] .sp-badge-moult-rim{animation:sp-badge-moult-rim 2.2s both}
.sp-badge-moult[data-moulting] .sp-badge-moult-sheen::after{animation:sp-badge-moult-sheen .7s 1.7s ease-in-out}
.sp-badge-moult-skin{animation:sp-badge-moult-left 1.5s both;transform-origin:0 70%}
.sp-badge-moult-skin[data-side=right]{animation-name:sp-badge-moult-right;transform-origin:100% 70%}
@keyframes sp-badge-moult-leave{to{opacity:0}}
@keyframes sp-badge-moult-dull{from{background:var(--sp-tone)}}
@keyframes sp-badge-moult-left{0%{translate:0 0;rotate:0deg;opacity:1}8%{translate:-1px 0}14%{translate:-2px 0}40%{translate:-20px 0;rotate:y -40deg;opacity:1;animation-timing-function:ease-in}60%{translate:-30px 8px;rotate:y -55deg}100%{translate:-42px 76px;rotate:y -68deg;opacity:0}}
@keyframes sp-badge-moult-right{0%{translate:0 0;rotate:0deg;opacity:1}8%{translate:1px 0}14%{translate:2px 0}40%{translate:20px 0;rotate:y 40deg;opacity:1;animation-timing-function:ease-in}60%{translate:30px 8px;rotate:y 55deg}100%{translate:42px 76px;rotate:y 68deg;opacity:0}}
@keyframes sp-badge-moult-climb{0%,10%{scale:.6 .7;translate:0 10px}34%{scale:.66 .86;translate:0 -18px}46%{scale:.74 .8;translate:0 -10px}62%{scale:1.14 1.02;translate:0 0}72%{scale:.94 1.09}81%{scale:1.05 .96}90%{scale:.985 1.015}100%{scale:1;translate:0 0}}
@keyframes sp-badge-moult-harden{0%,42%{clip-path:polygon(${CRUMPLED});background:var(--sp-tone-soft)}62%{clip-path:polygon(${FULL});background:var(--sp-tone-soft)}78%{background:var(--sp-tone-soft)}92%,100%{clip-path:polygon(${FULL});background:var(--sp-tone)}}
@keyframes sp-badge-moult-ink{0%,30%{color:var(--sp-ink);opacity:0}50%{opacity:1}78%{color:var(--sp-ink)}92%,100%{color:var(--sp-on-tone)}}
@keyframes sp-badge-moult-crease{0%,20%{opacity:0}30%,55%{opacity:1}85%,100%{opacity:0}}
@keyframes sp-badge-moult-rim{0%,75%{opacity:0}100%{opacity:.6}}
@keyframes sp-badge-moult-sheen{to{translate:420% 0}}
@media (prefers-reduced-motion:reduce){
.sp-badge-moult[data-moulting] *,.sp-badge-moult[data-moulting] .sp-badge-moult-sheen::after{animation:none}
.sp-badge-moult-skin{animation:sp-badge-moult-fade .3s both}
}
@keyframes sp-badge-moult-fade{to{opacity:0}}
@media (forced-colors:active){.sp-badge-moult-badge{border:2px solid CanvasText;border-radius:16px}.sp-badge-moult-skin{display:none}}
`;

export interface BadgeMoultProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The rank on the badge. When it changes, the old badge is shed. */
  rank: string;
}

/** On promotion the old rank splits down the middle like a shed skin. The new one climbs out soft and creased, then fills out and hardens. */
export function BadgeMoult({ rank, className, ...props }: BadgeMoultProps) {
  const [ranks, setRanks] = useState({ now: rank, before: '', times: 0 });
  if (ranks.now !== rank) setRanks({ now: rank, before: ranks.now, times: ranks.times + 1 });

  return (
    <>
      <Style name="badge-moult">{css}</Style>
      <span {...props} className={classes('sp sp-badge-moult', className)} data-moulting={ranks.times ? '' : undefined}>
        <span key={ranks.times} className="sp-badge-moult-badge">
          <span className="sp-badge-moult-face" />
          <svg className="sp-badge-moult-rim" viewBox="0 0 100 100" preserveAspectRatio="none" width="128" height="152" aria-hidden="true">
            <path vectorEffect="non-scaling-stroke" d="M50 0L74 5L100 12V34L98 58L88 78L70 91L50 100L30 91L12 78L2 58L0 34V12L26 5Z" />
          </svg>
          <svg className="sp-badge-moult-creases" viewBox="0 0 144 168" aria-hidden="true">
            <path d="M30 28l20 16 -6 14M116 32l-24 16 10 10M40 130l22 -20 26 8M12 68l12 16M132 62l-10 20M70 20l8 26M112 114l-20 -6" stroke="var(--sp-tone)" strokeWidth="2.5" opacity=".55" />
            <path d="M32 32l20 16 -6 14M114 37l-22 15 9 9M41 135l22 -20 26 8" stroke="var(--sp-card)" strokeWidth="2.5" />
          </svg>
          <span className="sp-badge-moult-sheen" />
          <span className="sp-badge-moult-word">{rank}</span>
        </span>
        {ranks.times > 0 &&
          ['left', 'right'].map((side) => (
            <span key={`${side} ${ranks.times}`} className="sp-badge-moult-skin" data-side={side} aria-hidden="true" style={{ clipPath: `polygon(${side === 'left' ? LEFT : RIGHT})` }}>
              <i />
              <span>{ranks.before}</span>
            </span>
          ))}
        <span className="sp-sr" role="status">
          {ranks.times ? rank : ''}
        </span>
      </span>
    </>
  );
}
