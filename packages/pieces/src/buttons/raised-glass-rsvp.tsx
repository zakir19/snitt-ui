'use client';

import { useId, useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

/** A wine glass standing on the point 0 0. */
const BOWL = 'M-17-92C-21-66-14-46 0-44C14-46 21-66 17-92';

// lint-ok: physical - the two glasses mirror each other around the middle
const css = `
.sp-raised-glass-rsvp{position:relative;display:inline-block;padding-top:104px}
.sp-raised-glass-rsvp button{display:block;width:264px;height:60px;border-radius:14px;background:var(--sp-ink);color:var(--sp-paper);border:1px solid transparent;font-size:18px;font-weight:700;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 12px;transition:scale var(--sp-press)}
.sp-raised-glass-rsvp button:active{scale:.97}
.sp-raised-glass-rsvp svg{position:absolute;left:50%;top:0;width:264px;height:105px;margin-left:-132px;overflow:visible;pointer-events:none}
.sp-raised-glass-rsvp-glass{rotate:0deg;translate:0 0;transition:rotate 320ms var(--sp-out),translate 320ms var(--sp-out)}
.sp-raised-glass-rsvp-drink{transform-origin:0 -70px;rotate:0deg;transition:rotate 320ms var(--sp-out)}
.sp-raised-glass-rsvp[data-yes] .sp-raised-glass-rsvp-glass{rotate:calc(var(--side)*22deg);translate:calc(var(--side)*30px) -12px;transition:translate 380ms var(--sp-out),rotate 620ms linear(0,.02 8%,.09 17%,.25 27%,.52 38%,1 52%,.93 58%,.9 63%,.93 68%,1 76%,.985 84%,1)}
.sp-raised-glass-rsvp[data-yes] .sp-raised-glass-rsvp-drink{rotate:calc(var(--side)*-22deg);transition:rotate 520ms cubic-bezier(.4,0,.6,1) 60ms}
.sp-raised-glass-rsvp[data-yes] .sp-raised-glass-rsvp-slosh{animation:sp-raised-glass-rsvp-slosh 1500ms ease-in-out 300ms both}
.sp-raised-glass-rsvp-slosh{transform-origin:0 -70px}
.sp-raised-glass-rsvp-ring{fill:none;stroke:var(--sp-2);opacity:0;transform-origin:132px 12px}
.sp-raised-glass-rsvp[data-yes] .sp-raised-glass-rsvp-ring{animation:sp-raised-glass-rsvp-ring 700ms var(--sp-out) calc(320ms + var(--i)*130ms) forwards}
.sp-raised-glass-rsvp-drop{fill:var(--sp-3);opacity:0}
.sp-raised-glass-rsvp[data-yes] .sp-raised-glass-rsvp-drop{animation:sp-raised-glass-rsvp-drop 620ms cubic-bezier(.3,0,.7,1) 320ms forwards}
@keyframes sp-raised-glass-rsvp-slosh{0%{rotate:0deg}14%{rotate:calc(var(--side)*26deg)}31%{rotate:calc(var(--side)*-19deg)}48%{rotate:calc(var(--side)*12deg)}65%{rotate:calc(var(--side)*-7deg)}82%{rotate:calc(var(--side)*3deg)}100%{rotate:0deg}}
@keyframes sp-raised-glass-rsvp-ring{0%{scale:.2;opacity:1;stroke-width:4}100%{scale:1.7;opacity:0;stroke-width:1}}
@keyframes sp-raised-glass-rsvp-drop{0%{opacity:1;translate:0 0}45%{translate:var(--x) -22px}100%{translate:calc(var(--x)*1.7) 26px;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-raised-glass-rsvp button,.sp-raised-glass-rsvp-glass,.sp-raised-glass-rsvp-drink,.sp-raised-glass-rsvp[data-yes] :is(.sp-raised-glass-rsvp-glass,.sp-raised-glass-rsvp-drink){transition:none}.sp-raised-glass-rsvp[data-yes] :is(.sp-raised-glass-rsvp-slosh,.sp-raised-glass-rsvp-ring,.sp-raised-glass-rsvp-drop){animation:none}}
@media (forced-colors:active){.sp-raised-glass-rsvp button{border-color:ButtonText}}
`;

export interface RaisedGlassRsvpProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What it says before. */
  label?: string;
  /** What it says once accepted. */
  accepted?: string;
  /** Called with the new answer. */
  onAcceptedChange?: (accepted: boolean) => void;
}

/**
 * Saying yes raises a toast: a glass swings in from each end until the rims
 * meet above the label, they ring, and the drink slops and settles.
 */
export function RaisedGlassRsvp({ label = 'Accept invitation', accepted = 'See you there', onAcceptedChange, onClick, className, type = 'button', ...props }: RaisedGlassRsvpProps) {
  const [yes, setYes] = useState(false);
  const id = useId();

  return (
    <>
      <Style name="raised-glass-rsvp">{css}</Style>
      <span className={classes('sp sp-raised-glass-rsvp', className)} data-yes={yes || undefined}>
        <svg viewBox="0 0 264 105" aria-hidden="true">
          <clipPath id={id}>
            <path d={BOWL} />
          </clipPath>
          {[1, -1].map((side) => (
            <g key={side} transform={`translate(${132 - side * 80} 103)`}>
              <g className="sp-raised-glass-rsvp-glass" style={vars({ '--side': side })}>
                <g clipPath={`url(#${id})`}>
                  <g className="sp-raised-glass-rsvp-drink">
                    <g className="sp-raised-glass-rsvp-slosh">
                      <rect x="-60" y="-70" width="120" height="70" fill="var(--sp-3)" />
                    </g>
                  </g>
                </g>
                <path d={`${BOWL}M0-44V0M-15 0H15`} fill="none" stroke="var(--sp-ink)" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
          ))}
          {[0, 1].map((i) => (
            <circle key={i} className="sp-raised-glass-rsvp-ring" cx="132" cy="12" r="24" style={vars({ '--i': i })} />
          ))}
          {[-26, -9, 14, 30].map((x) => (
            <circle key={x} className="sp-raised-glass-rsvp-drop" cx="132" cy="10" r={Math.abs(x) > 20 ? 2.5 : 3.5} style={vars({ '--x': `${x}px` })} />
          ))}
        </svg>
        <button
          {...props}
          type={type}
          aria-pressed={yes}
          onClick={(event) => {
            onClick?.(event);
            setYes(!yes);
            onAcceptedChange?.(!yes);
          }}
        >
          {yes ? accepted : label}
        </button>
      </span>
    </>
  );
}
