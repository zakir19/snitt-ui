import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-lifebuoy-help-button{--d:1;position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:148px;min-height:56px;margin-inline-end:124px;padding:0 24px;border:1px solid transparent;border-radius:14px;background:var(--sp-ink);color:var(--sp-paper);font-size:17px;font-weight:650;white-space:nowrap;transition:scale var(--sp-press)}
[dir=rtl] .sp-lifebuoy-help-button{--d:-1}
.sp-lifebuoy-help-button:active{scale:.97}
.sp-lifebuoy-help-button-sea{position:absolute;inset-inline-start:100%;top:50%;width:132px;height:140px;margin-top:-92px;margin-inline-start:-8px;overflow:visible;pointer-events:none}
[dir=rtl] .sp-lifebuoy-help-button-sea{scale:-1 1}
.sp-lifebuoy-help-button-line{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round;stroke-dasharray:1 1;stroke-dashoffset:1;opacity:0;transition:stroke-dashoffset 560ms linear(0,.08 12%,.18 20%,.18 30%,.36 40%,.36 50%,.58 60%,.58 70%,.82 80%,.82 88%,1),opacity 0s 560ms}
.sp-lifebuoy-help-button-buoy{offset-path:path('M6 92C14 20 64 6 92 98');offset-rotate:0deg;offset-distance:0%;opacity:0;scale:.3;transition:offset-distance 560ms linear(0,.08 12%,.18 20%,.18 30%,.36 40%,.36 50%,.58 60%,.58 70%,.82 80%,.82 88%,1),scale 560ms cubic-bezier(.6,0,.9,.5),opacity 0s 560ms}
.sp-lifebuoy-help-button-ring{transform-box:fill-box;transform-origin:center}
.sp-lifebuoy-help-button-splash{fill:none;stroke:var(--sp-tone);stroke-width:2;transform-box:fill-box;transform-origin:center;opacity:0}
.sp-lifebuoy-help-button-water{fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round;opacity:0;transition:opacity 200ms 300ms}
.sp-lifebuoy-help-button:is(:hover,:focus-visible) :is(.sp-lifebuoy-help-button-line,.sp-lifebuoy-help-button-buoy,.sp-lifebuoy-help-button-water){opacity:1}
.sp-lifebuoy-help-button:is(:hover,:focus-visible) .sp-lifebuoy-help-button-line{stroke-dashoffset:0;transition:stroke-dashoffset 520ms cubic-bezier(.35,.2,.6,1),opacity 0s}
.sp-lifebuoy-help-button:is(:hover,:focus-visible) .sp-lifebuoy-help-button-buoy{offset-distance:100%;scale:1;transition:offset-distance 520ms cubic-bezier(.35,.2,.6,1),scale 520ms var(--sp-out),opacity 0s}
.sp-lifebuoy-help-button:is(:hover,:focus-visible) .sp-lifebuoy-help-button-water{transition:opacity 150ms 500ms}
.sp-lifebuoy-help-button:is(:hover,:focus-visible) .sp-lifebuoy-help-button-ring{animation:sp-lifebuoy-help-button-land 560ms 500ms both,sp-lifebuoy-help-button-bob 1900ms ease-in-out 1060ms infinite}
.sp-lifebuoy-help-button:is(:hover,:focus-visible) .sp-lifebuoy-help-button-splash{animation:sp-lifebuoy-help-button-splash 700ms ease-out 500ms}
.sp-lifebuoy-help-button:is(:hover,:focus-visible) .sp-lifebuoy-help-button-splash:nth-of-type(2){animation-delay:680ms}
@keyframes sp-lifebuoy-help-button-land{0%{translate:0 0;scale:1}22%{translate:0 9px;scale:1.14 .72}52%{translate:0 -7px;scale:.95 1.05}76%{translate:0 3px;scale:1.03 .95}100%{translate:0 0;scale:1}}
@keyframes sp-lifebuoy-help-button-bob{25%{translate:0 3px;rotate:7deg}50%{translate:0 0;rotate:0deg}75%{translate:0 -3px;rotate:-7deg}}
@keyframes sp-lifebuoy-help-button-splash{0%{scale:.5;opacity:1}100%{scale:2;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-lifebuoy-help-button,.sp-lifebuoy-help-button-line,.sp-lifebuoy-help-button-buoy,.sp-lifebuoy-help-button-water,.sp-lifebuoy-help-button:is(:hover,:focus-visible) :is(.sp-lifebuoy-help-button-line,.sp-lifebuoy-help-button-buoy,.sp-lifebuoy-help-button-water){transition:opacity 150ms;scale:1;offset-distance:100%;stroke-dashoffset:0}.sp-lifebuoy-help-button:is(:hover,:focus-visible) :is(.sp-lifebuoy-help-button-ring,.sp-lifebuoy-help-button-splash){animation:none}}
@media (forced-colors:active){.sp-lifebuoy-help-button{border-color:ButtonText}}
`;

export interface LifebuoyHelpButtonProps extends ComponentProps<'button'> {
  /** What the button does, such as “Get help”. */
  children: ReactNode;
}

/**
 * A help button that throws you a ring buoy. Point at it or focus it and the
 * buoy flies out on its line, lands with a splash and bobs. Leave and it is
 * hauled back hand over hand.
 */
export function LifebuoyHelpButton({ children, className, type = 'button', ...props }: LifebuoyHelpButtonProps) {
  return (
    <>
      <Style name="lifebuoy-help-button">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-lifebuoy-help-button', className)}
      >
        {children}
        <svg className="sp-lifebuoy-help-button-sea" viewBox="0 0 132 140" aria-hidden="true">
          <path className="sp-lifebuoy-help-button-water" d="M58 122q9-6 17 0t17 0t17 0t17 0" />
          <ellipse className="sp-lifebuoy-help-button-splash" cx="92" cy="108" rx="26" ry="10" />
          <ellipse className="sp-lifebuoy-help-button-splash" cx="92" cy="108" rx="26" ry="10" />
          {/* The flight of the buoy, stopped where the rope meets the ring. Both pay out on the same curve, so they stay tied. */}
          <path className="sp-lifebuoy-help-button-line" pathLength={1} d="M6 92C13.3 26.5 55.3 9 84 75.7" />
          <g className="sp-lifebuoy-help-button-buoy">
            <g className="sp-lifebuoy-help-button-ring">
              <circle r="17" fill="none" stroke="var(--sp-bad)" strokeWidth="12" />
              <circle r="17" fill="none" stroke="#fff" strokeWidth="12" strokeDasharray="10 16.7" strokeDashoffset="5" />
              <circle r="23" fill="none" stroke="var(--sp-ink)" strokeWidth="1.2" />
              <circle r="11" fill="none" stroke="var(--sp-ink)" strokeWidth="1.2" />
            </g>
          </g>
        </svg>
      </button>
    </>
  );
}
