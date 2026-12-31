import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const css = `
.sp-prize-rosette{position:relative;isolation:isolate;display:flex;flex-direction:column;align-items:center;width:240px;max-width:100%;margin:0;padding-block-end:4px;text-align:center}
.sp-prize-rosette-flower{position:relative;width:176px;height:176px}
.sp-prize-rosette-flower::before{content:'';position:absolute;inset:22px;z-index:-1}
.sp-prize-rosette-pleat{position:absolute;bottom:50%;left:calc(50% - var(--w)/2);width:var(--w);height:var(--h);transform-origin:50% 100%;rotate:var(--a);background:linear-gradient(90deg,color-mix(in oklab,var(--c),#fff 16%),var(--c) 48%,color-mix(in oklab,var(--c),#000 30%) 52%,color-mix(in oklab,var(--c),#000 8%));clip-path:polygon(50% 100%,0 9px,14% 2px,32% 0,50% 5px,68% 0,86% 2px,100% 9px);animation:sp-prize-rosette-fan 900ms var(--d) cubic-bezier(.45,0,.2,1.08) both}
.sp-prize-rosette-button{position:absolute;inset:40px;display:grid;place-items:center;border-radius:50%;background:var(--sp-card);color:var(--sp-ink);border:4px solid var(--sp-ink);outline:2px solid var(--sp-card);outline-offset:-8px;font-size:46px;font-weight:800;letter-spacing:-.04em;line-height:1;animation:sp-prize-rosette-pin var(--sp-loose) 860ms both}
.sp-prize-rosette-button sup{font-size:.42em;letter-spacing:0;margin-inline-start:2px}
.sp-prize-rosette-tail{position:absolute;z-index:-1;top:104px;left:calc(50% - 21px);width:42px;height:var(--len);transform-origin:50% 0;rotate:var(--a);background:linear-gradient(90deg,transparent 7px,var(--sp-on-tone) 7px 9px,transparent 9px 33px,var(--sp-on-tone) 33px 35px,transparent 35px),var(--sp-tone);clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 18px),0 100%);animation:sp-prize-rosette-drop 420ms var(--d) cubic-bezier(.4,0,.7,1) both,sp-prize-rosette-swing 2200ms calc(var(--d) + 180ms) both}
.sp-prize-rosette-tail:last-of-type{background-color:color-mix(in oklab,var(--sp-tone),#000 22%)}
.sp-prize-rosette-caption{margin-block-start:80px;font-size:17px;font-weight:600;line-height:1.35;text-wrap:balance;animation:sp-prize-rosette-say 400ms 1300ms both}
@keyframes sp-prize-rosette-fan{from{rotate:0deg;scale:.25 .25;opacity:0}12%{opacity:1}55%{scale:1 1.06}}
@keyframes sp-prize-rosette-pin{from{scale:1.7;opacity:0}30%{opacity:1}}
@keyframes sp-prize-rosette-drop{from{translate:0 -84px;scale:1 .4;opacity:0}20%{opacity:1}}
@keyframes sp-prize-rosette-swing{0%{rotate:0deg}16%{rotate:calc(var(--a)*2.1)}32%{rotate:calc(var(--a)*.2)}48%{rotate:calc(var(--a)*1.55)}63%{rotate:calc(var(--a)*.65)}77%{rotate:calc(var(--a)*1.18)}89%{rotate:calc(var(--a)*.93)}100%{rotate:var(--a)}}
@keyframes sp-prize-rosette-say{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-prize-rosette *{animation:sp-prize-rosette-say 200ms both!important}}
@media (forced-colors:active){.sp-prize-rosette-pleat{border-block-start:12px solid CanvasText}.sp-prize-rosette-tail{background:CanvasText}}
`;

export interface PrizeRosetteProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** The place that was won, such as 1. */
  rank: ReactNode;
  /** The small letters after the number, such as “st”. */
  suffix?: string;
  /** What it was won for. */
  children: ReactNode;
}

/** Pleats of a rosette: how many, how long, how wide and which colour. */
const RINGS = [
  { count: 22, length: 88, width: 34, color: 'var(--sp-tone)', delay: 0 },
  { count: 18, length: 66, width: 30, color: 'color-mix(in oklab,var(--sp-tone),var(--sp-on-tone) 60%)', delay: 180 },
];

/** A show rosette: the pleats fan round one after another, then two ribbon tails drop from behind it and swing to rest. */
export function PrizeRosette({ rank, suffix, children, className, ...props }: PrizeRosetteProps) {
  return (
    <>
      <Style name="prize-rosette">{css}</Style>
      <figure {...props} className={classes('sp sp-prize-rosette', className)}>
        {/* lint-ok: physical - the two tails hang left and right of the pin */}
        <span className="sp-prize-rosette-tail" style={vars({ '--a': '15deg', '--len': '142px', '--d': '1000ms' })} aria-hidden="true" />
        <span className="sp-prize-rosette-tail" style={vars({ '--a': '-13deg', '--len': '126px', '--d': '1120ms' })} aria-hidden="true" />
        <div className="sp-prize-rosette-flower">
          {RINGS.map((ring, at) => (
            <span key={at} aria-hidden="true">
              {Array.from({ length: ring.count }, (_, index) => (
                <span
                  key={index}
                  className="sp-prize-rosette-pleat"
                  style={vars({ '--a': `${((index + at / 2) * (360 / ring.count)).toFixed(2)}deg`, '--h': `${ring.length}px`, '--w': `${ring.width}px`, '--c': ring.color, '--d': `${ring.delay + index * 9}ms` })}
                />
              ))}
            </span>
          ))}
          <span className="sp-prize-rosette-button">
            <span>
              {rank}
              {suffix && <sup>{suffix}</sup>}
            </span>
          </span>
        </div>
        <figcaption className="sp-prize-rosette-caption">{children}</figcaption>
      </figure>
    </>
  );
}
