'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-cast-off{--s:1;display:grid;justify-items:center;width:min(100%,300px)}
[dir=rtl] .sp-cast-off{--s:-1}
.sp-cast-off-water{position:relative;width:100%;height:252px;overflow:clip;border-radius:16px;background:light-dark(oklch(.93 .025 235),oklch(.25 .035 245))}
.sp-cast-off-ripple{position:absolute;width:44px;height:8px;border-top:2px solid light-dark(oklch(.79 .06 235),oklch(.4 .06 240));border-radius:50%;animation:sp-cast-off-lap 3600ms calc(var(--i)*-900ms) ease-in-out infinite alternate}
@keyframes sp-cast-off-lap{from{translate:-7px 0}to{translate:7px 0}}
.sp-cast-off-quay{position:absolute;inset-inline:0;bottom:0;height:46px;background:var(--sp-soft);border-top:4px solid var(--sp-edge)}
.sp-cast-off-cleat{position:absolute;z-index:1;bottom:18px;inset-inline-start:calc(50% - 30px);width:60px;height:30px;fill:var(--sp-ink)}
.sp-cast-off-boat{position:absolute;top:22px;inset-inline:30px;height:136px}
.sp-cast-off-card{position:relative;height:100%;padding:16px 18px;border-radius:14px 14px 34px 34px;background:var(--sp-card);box-shadow:0 0 0 1px var(--sp-line),0 8px 0 -2px light-dark(oklch(.82 .05 235),oklch(.18 .03 245));font-size:13px;color:var(--sp-quiet)}
.sp-cast-off-card strong{display:block;font-size:17px;color:var(--sp-ink)}
.sp-cast-off-rope{position:absolute;top:126px;inset-inline-start:calc(50% - 40px);width:80px;height:90px;overflow:visible;fill:none;stroke:light-dark(oklch(.56 .08 65),oklch(.72 .08 75));stroke-width:5;stroke-linecap:round;pointer-events:none;z-index:2}
.sp-cast-off-rope circle{fill:var(--sp-card);stroke-width:3.500}
.sp-cast-off-loop{transform-origin:40px 66px}
.sp-cast-off-boat[data-leaving]{animation:sp-cast-off-drift 2100ms 260ms cubic-bezier(.45,.05,.3,1) both;pointer-events:none}
@keyframes sp-cast-off-drift{0%{translate:0 0;rotate:0deg}12%{translate:calc(var(--s)*-5px) -3px}to{translate:calc(var(--s)*330px) -26px;rotate:calc(var(--s)*19deg)}}
.sp-cast-off-boat[data-leaving] .sp-cast-off-loop{animation:sp-cast-off-lift 520ms var(--sp-out) both}
@keyframes sp-cast-off-lift{35%{translate:0 -24px;scale:1.25 1}to{translate:-14px -36px;scale:.7 .8;rotate:-24deg}}
.sp-cast-off-boat[data-leaving] .sp-cast-off-line{animation:sp-cast-off-slack 520ms var(--sp-out) both}
@keyframes sp-cast-off-slack{to{d:path('M40 2C58 12 62 22 50 30S30 34 30 30')}}
.sp-cast-off-boat[data-arriving]{animation:sp-cast-off-nose 1500ms 880ms both}
@keyframes sp-cast-off-nose{0%{translate:calc(var(--s)*-330px) -10px;rotate:calc(var(--s)*-8deg);animation-timing-function:cubic-bezier(.2,.6,.3,1)}62%{translate:calc(var(--s)*9px) 3px;rotate:calc(var(--s)*1.600deg);animation-timing-function:ease-in-out}82%{translate:calc(var(--s)*-4px) 0;rotate:calc(var(--s)*-.700deg);animation-timing-function:ease-in-out}to{translate:0 0;rotate:0deg}}
.sp-cast-off-boat[data-arriving] .sp-cast-off-loop{animation:sp-cast-off-throw 520ms 2040ms var(--sp-out) both}
@keyframes sp-cast-off-throw{from{translate:0 -38px;scale:1.3 1;rotate:-18deg;opacity:0}30%{opacity:1}72%{translate:0 3px;scale:1 1}}
.sp-cast-off button{min-height:42px;margin-top:12px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-cast-off button:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-cast-off-ripple,.sp-cast-off-boat *{animation:none!important}.sp-cast-off-boat[data-leaving]{display:none}.sp-cast-off-boat[data-arriving]{animation:sp-cast-off-fade 200ms both}.sp-cast-off button{transition:none}}
@keyframes sp-cast-off-fade{from{opacity:0}}
@media (forced-colors:active){.sp-cast-off-rope,.sp-cast-off-cleat{stroke:CanvasText}.sp-cast-off-card{border:1px solid CanvasText}}
`;

export interface CastOffProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The queue of cards. The first is moored, and it goes round again at the end. */
  items: readonly ReactNode[];
  /** Text of the button that lifts the rope. */
  action?: string;
  /** Called with the place of the card that has been cast off. */
  onCastOff?: (index: number) => void;
}

/** A card moored to a quay by a rope loop. Lift the loop and it drifts away while the next one noses in. */
export function CastOff({ items, action = 'Cast off', onCastOff, className, ...props }: CastOffProps) {
  const [turn, setTurn] = useState(0);
  const boat = (at: number, kind: 'leaving' | 'arriving' | 'moored'): ReactNode => (
    <div
      key={at}
      className="sp-cast-off-boat"
      data-leaving={kind === 'leaving' || undefined}
      data-arriving={kind === 'arriving' || undefined}
      aria-hidden={kind === 'leaving' || undefined}
      inert={kind === 'leaving'}
    >
      <div className="sp-cast-off-card">{items[at % items.length]}</div>
      <svg className="sp-cast-off-rope" viewBox="0 0 80 90" aria-hidden="true">
        <path className="sp-cast-off-line" d="M40 2C41 24 39 44 40 58" />
        <ellipse className="sp-cast-off-loop" cx="40" cy="68" rx="25" ry="10" />
        <circle cx="40" cy="2" r="6" />
      </svg>
    </div>
  );

  return (
    <>
      <Style name="cast-off">{css}</Style>
      <div {...props} className={classes('sp sp-cast-off', className)}>
        <div className="sp-cast-off-water">
          {[
            [6, 8], [78, 22], [2, 62], [84, 56], [40, 3],
          ].map(([x, y], index) => (
            <span key={index} className="sp-cast-off-ripple" aria-hidden="true" style={{ insetInlineStart: `${x}%`, top: `${y}%`, animationDelay: `${index * -900}ms` }} />
          ))}
          <div className="sp-cast-off-quay" aria-hidden="true" />
          <svg className="sp-cast-off-cleat" viewBox="0 0 60 30" aria-hidden="true">
            <path d="M2 9q0-7 8-5l12 4h16l12-4q8-2 8 5t-8 6L38 14v10h6v5H16v-5h6V14l-12 1Q2 16 2 9Z" />
          </svg>
          <div role="status">{turn === 0 ? boat(0, 'moored') : [boat(turn - 1, 'leaving'), boat(turn, 'arriving')]}</div>
        </div>
        <button
          type="button"
          onClick={() => {
            onCastOff?.(turn % items.length);
            setTurn(turn + 1);
          }}
        >
          {action}
        </button>
      </div>
    </>
  );
}
