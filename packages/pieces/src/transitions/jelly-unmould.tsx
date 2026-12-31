import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-jelly-unmould{position:relative;display:grid;isolation:isolate}
.sp-jelly-unmould>*{grid-area:1/1;min-width:0}
.sp-jelly-unmould-set{transform-origin:50% 100%}
.sp-jelly-unmould[data-ready] .sp-jelly-unmould-set{animation:sp-jelly-unmould-wobble 1150ms ease-in-out 330ms backwards}
.sp-jelly-unmould:not([data-ready]) .sp-jelly-unmould-set{visibility:hidden}
.sp-jelly-unmould-mould{position:relative;z-index:1;border-radius:16px;background:light-dark(#c7ccd6,#454b57);pointer-events:none;transform-origin:50% 0}
.sp-jelly-unmould-mould::before{content:'';position:absolute;inset:7px;border-radius:11px;background:repeating-linear-gradient(90deg,light-dark(#d6dae2,#525967) 0 14px,light-dark(#bcc2ce,#3d434e) 14px 28px)}
.sp-jelly-unmould-mould::after{content:'';position:absolute;inset:auto -5px -4px;height:9px;border-radius:5px;background:light-dark(#aab1be,#5b6270)}
.sp-jelly-unmould:not([data-ready]) .sp-jelly-unmould-mould{animation:sp-jelly-unmould-wait 1800ms ease-in-out infinite}
.sp-jelly-unmould[data-ready] .sp-jelly-unmould-mould{animation:sp-jelly-unmould-lift 760ms linear forwards}
@keyframes sp-jelly-unmould-wait{0%,72%,100%{rotate:0deg}78%{rotate:-.7deg}84%{rotate:.6deg}90%{rotate:-.3deg}}
@keyframes sp-jelly-unmould-lift{0%{transform:none;animation-timing-function:ease-in-out}16%{transform:rotate(-2.2deg)}30%{transform:rotate(1.8deg);animation-timing-function:ease-in}42%{transform:translateY(-3%) rotate(0);animation-timing-function:cubic-bezier(.5,0,.75,.4)}99%{transform:translateY(-150%) rotate(5deg);visibility:visible}100%{transform:translateY(-150%) rotate(5deg);visibility:hidden}}
@keyframes sp-jelly-unmould-wobble{0%{transform:scale(1.03,.95)}14%{transform:scale(.965,1.055) skewX(-1.2deg)}30%{transform:scale(1.03,.965) skewX(1.4deg)}46%{transform:scale(.985,1.02) skewX(-1deg)}62%{transform:scale(1.01,.99) skewX(.6deg)}80%{transform:scale(.997,1.004)}100%{transform:none}}
@media (forced-colors:active){.sp-jelly-unmould-mould{border:2px solid;background:Canvas}}
@media (prefers-reduced-motion:reduce){.sp-jelly-unmould .sp-jelly-unmould-set,.sp-jelly-unmould .sp-jelly-unmould-mould{animation:none!important}.sp-jelly-unmould[data-ready] .sp-jelly-unmould-mould{visibility:hidden}}
`;

export interface JellyUnmouldProps extends ComponentProps<'div'> {
  /** Whether what is inside is there. */
  ready: boolean;
  /** What waits under the mould. It takes its room from the start, so nothing jumps. */
  children: ReactNode;
  /** What a screen reader hears while it is not there. */
  label?: string;
}

/** A placeholder that is a mould. When the content is there it loosens with a small twist, lifts straight off, and what was in it wobbles once and sets. */
export function JellyUnmould({ ready, children, label = 'Loading', className, ...props }: JellyUnmouldProps) {
  return (
    <>
      <Style name="jelly-unmould">{css}</Style>
      <div {...props} className={classes('sp sp-jelly-unmould', className)} data-ready={ready || undefined} aria-busy={!ready}>
        <div className="sp-jelly-unmould-set">{children}</div>
        <div className="sp-jelly-unmould-mould" aria-hidden="true" />
        {ready ? null : <span className="sp-sr">{label}</span>}
      </div>
    </>
  );
}
