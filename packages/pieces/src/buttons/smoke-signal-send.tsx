'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

/** One lift of the blanket, in milliseconds. */
const FLAP = 640;
/** A puff is a heap of round heads: x, y and radius. */
const HEADS = [
  [-17, 4, 13],
  [-3, -7, 17],
  [15, -1, 14],
  [5, 9, 13],
  [-9, 10, 10],
] as const;

// lint-ok: physical - fire, blanket and sky are centred, and smoke drifts with the wind
const css = `
.sp-smoke-signal-send{position:relative;display:inline-block;padding-top:180px;isolation:isolate}
.sp-smoke-signal-send button{position:relative;display:grid;place-items:end center;width:232px;height:74px;padding-bottom:17px;border-radius:16px;background:var(--sp-ink);color:var(--sp-paper);border:1px solid transparent;font-size:18px;font-weight:650;transition:scale var(--sp-press)}
.sp-smoke-signal-send button:active{scale:.97}
.sp-smoke-signal-send-pit{position:absolute;top:9px;left:50%;width:108px;height:14px;margin-left:-54px;border-radius:50%;background:color-mix(in oklab,var(--sp-paper) 18%,var(--sp-ink));overflow:clip}
.sp-smoke-signal-send-pit::after{content:'';position:absolute;inset:4px 14px 1px;border-radius:50%;background:radial-gradient(circle at 20% 50%,var(--sp-8) 0 3px,transparent 4px),radial-gradient(circle at 44% 70%,var(--sp-2) 0 3px,transparent 4px),radial-gradient(circle at 63% 35%,var(--sp-8) 0 4px,transparent 5px),radial-gradient(circle at 85% 65%,var(--sp-2) 0 2px,transparent 3px)}
.sp-smoke-signal-send-blanket{position:absolute;left:50%;top:166px;margin-left:-72px;overflow:visible;pointer-events:none;transform-origin:88% 60%}
.sp-smoke-signal-send-sky{position:absolute;left:50%;top:184px;width:1px;height:1px;overflow:visible;pointer-events:none}
.sp-smoke-signal-send-wind,.sp-smoke-signal-send-puff{opacity:0}
.sp-smoke-signal-send-wind{opacity:1}
.sp-smoke-signal-send-puff circle{transform-box:fill-box;transform-origin:center;stroke:var(--sp-edge);stroke-width:3}
.sp-smoke-signal-send-fill circle{stroke:none;fill:light-dark(color-mix(in oklab,var(--sp-ink) 11%,var(--sp-card)),color-mix(in oklab,var(--sp-ink) 26%,var(--sp-card)))}
.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-puff circle{animation:sp-smoke-signal-send-loosen 2400ms cubic-bezier(.6,0,.8,.8) calc(var(--i)*${FLAP}ms + 110ms) both}
.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-blanket{animation:sp-smoke-signal-send-flap ${FLAP}ms 3 both}
.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-wind{animation:sp-smoke-signal-send-lean 2400ms cubic-bezier(.4,0,.8,.7) calc(var(--i)*${FLAP}ms + 110ms) both}
.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-puff{animation:sp-smoke-signal-send-rise 2400ms cubic-bezier(.2,.25,.7,.8) calc(var(--i)*${FLAP}ms + 110ms) both}
@keyframes sp-smoke-signal-send-flap{0%{translate:0 0;rotate:0deg;scale:1 1}26%{translate:8px -52px;rotate:19deg;scale:.94 1.2}48%{translate:10px -56px;rotate:14deg;scale:.96 1}80%{translate:0 2px;rotate:-3deg;scale:1.04 .82}100%{translate:0 0;rotate:0deg;scale:1 1}}
@keyframes sp-smoke-signal-send-rise{0%{translate:0 0;scale:.2 .12;opacity:0}7%{opacity:1;scale:.7 .5}20%{scale:.85 .9}55%{opacity:1}100%{translate:0 -196px;scale:1.12 1;opacity:0}}
@keyframes sp-smoke-signal-send-lean{to{translate:calc(var(--wind)*112px) 0}}
/* The heads of a puff drift apart as it climbs, so it comes undone rather than just fading. */
@keyframes sp-smoke-signal-send-loosen{to{translate:calc(var(--x)*.9px) calc(var(--y)*.6px);scale:.72}}
@media (prefers-reduced-motion:reduce){
.sp-smoke-signal-send button{transition:none}
.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-blanket,.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-wind,.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-puff circle{animation:none}
.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-wind{translate:calc(var(--wind)*var(--i)*26px) calc(var(--i)*-46px - 48px)}
.sp-smoke-signal-send[data-run] .sp-smoke-signal-send-puff{animation:sp-smoke-signal-send-calm 3000ms calc(var(--i)*${FLAP}ms) both}
}
@keyframes sp-smoke-signal-send-calm{0%,100%{opacity:0}12%,70%{opacity:1}}
@media (forced-colors:active){.sp-smoke-signal-send button{border-color:ButtonText}}
`;

export interface SmokeSignalSendProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What the button says before it is pressed. */
  children: ReactNode;
  /** What it says once the three puffs are away. */
  sent?: string;
  /** Which way and how hard the smoke leans, from -1 to 1. */
  wind?: number;
  /** Called on the press. */
  onSend?: () => void;
}

/**
 * A send button that signals with smoke. The blanket over its fire is lifted
 * three times, and each lift lets one round puff climb away on the wind.
 */
export function SmokeSignalSend({ children, sent = 'Signal sent', wind = 0.7, onSend, onClick, className, type = 'button', ...props }: SmokeSignalSendProps) {
  const [run, setRun] = useState(0);
  const [away, setAway] = useState(false);
  const rough = useId();

  return (
    <>
      <Style name="smoke-signal-send">{css}</Style>
      <span className={classes('sp sp-smoke-signal-send', className)} data-run={run || undefined} style={vars({ '--wind': wind })}>
        {/* A new key for every press, so the smoke starts from the fire again. */}
        <svg key={`sky ${run}`} className="sp-smoke-signal-send-sky" width="1" height="1" aria-hidden="true">
          <filter id={rough} x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          {[0, 1, 2].map((index) => (
            <g key={index} className="sp-smoke-signal-send-wind" style={vars({ '--i': index })}>
              <g className="sp-smoke-signal-send-puff">
                <g filter={`url(#${rough})`}>
                  {HEADS.map(([x, y, r]) => (
                    <circle key={x} cx={x} cy={y - 8} r={r} style={vars({ '--x': x, '--y': y })} />
                  ))}
                  <g className="sp-smoke-signal-send-fill">
                    {HEADS.map(([x, y, r]) => (
                      <circle key={x} cx={x} cy={y - 8} r={r} style={vars({ '--x': x, '--y': y })} />
                    ))}
                  </g>
                </g>
              </g>
            </g>
          ))}
        </svg>
        <button
          {...props}
          type={type}
          onClick={(event) => {
            onClick?.(event);
            setAway(false);
            setRun(run + 1);
            onSend?.();
          }}
        >
          <span className="sp-smoke-signal-send-pit" aria-hidden="true" />
          {away ? sent : children}
        </button>
        <svg key={`blanket ${run}`} className="sp-smoke-signal-send-blanket" width="144" height="34" viewBox="0 0 144 34" aria-hidden="true" onAnimationEnd={() => setAway(true)}>
          {/* A wool camp blanket, seen a little from above: broad stripes and a fringe at both ends. */}
          <path d="M14 7Q43 3 72 5T130 7L134 27Q103 31 72 28T10 27Z" fill="var(--sp-8)" />
          <path d="M31 6L29 28M113 6L115 28" stroke="var(--sp-card)" strokeWidth="9" />
          <path d="M42 5L41 28M102 6L103 29" stroke="var(--sp-ink)" strokeWidth="3" />
          <path d="M14 7Q43 3 72 5T130 7L134 27Q103 31 72 28T10 27ZM13 11L4 10M12 16L3 17M11 22L2 23M131 11L140 10M132 16L141 17M133 22L142 23" fill="none" stroke="var(--sp-ink)" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span role="status" className="sp-sr">
          {away ? sent : ''}
        </span>
      </span>
    </>
  );
}
