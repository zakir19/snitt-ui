import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const css = `
.sp-running-stitch{position:relative;display:grid;gap:40px;padding-inline-start:44px}
.sp-running-stitch-seam{position:absolute;inset-block:6px;inset-inline-start:15px;width:3px;background:repeating-linear-gradient(var(--sp-line) 0 11px,transparent 11px 18px)}
.sp-running-stitch-thread{position:absolute;inset:0;background:repeating-linear-gradient(var(--sp-tone) 0 11px,transparent 11px 18px)}
.sp-running-stitch-needle{position:absolute;inset-inline-start:-3px;top:100%;width:9px;height:34px;display:none}
.sp-running-stitch-item{position:relative}
.sp-running-stitch-item::before{content:'';position:absolute;inset-inline-start:-37px;top:3px;width:19px;height:19px;border-radius:50%;background:var(--sp-card);border:3px solid var(--sp-tone)}
@supports (animation-timeline:scroll()){
@media (prefers-reduced-motion:no-preference){
.sp-running-stitch{view-timeline:--sp-running-stitch block}
.sp-running-stitch-thread{clip-path:inset(0 -6px 100% -6px);animation:sp-running-stitch-sew linear both;animation-timeline:--sp-running-stitch;animation-range:entry 60% exit 20%}
.sp-running-stitch-carry{position:absolute;inset:0;translate:0 -100%;animation:sp-running-stitch-carry linear both;animation-timeline:--sp-running-stitch;animation-range:entry 60% exit 20%}
.sp-running-stitch-needle{display:block}
.sp-running-stitch-item::before{animation:sp-running-stitch-knot linear both;animation-timeline:view();animation-range:cover 38% cover 50%}
}}
@keyframes sp-running-stitch-sew{to{clip-path:inset(0 -6px 0 -6px)}}
@keyframes sp-running-stitch-carry{to{translate:0 0}}
@keyframes sp-running-stitch-knot{from{border-color:var(--sp-line);scale:.7}60%{scale:1.25}}
`;

export interface RunningStitchProps extends Omit<ComponentProps<'ol'>, 'children'> {
  /** One entry per step of the story. */
  items: readonly ReactNode[];
}

/** A list along a seam. A needle sews it shut as you scroll, and ties a knot at every step it passes. */
export function RunningStitch({ items, className, ...props }: RunningStitchProps) {
  return (
    <>
      <Style name="running-stitch">{css}</Style>
      <ol {...props} className={classes('sp sp-running-stitch', className)}>
        <li className="sp-running-stitch-seam" aria-hidden="true">
          <span className="sp-running-stitch-thread" />
          <span className="sp-running-stitch-carry">
            <svg className="sp-running-stitch-needle" viewBox="0 0 9 34">
              <path d="M4.5 34C3 24 1.5 14 1.5 5a3 3 0 0 1 6 0c0 9-1.500 19-3 29Z" fill="var(--sp-ink)" />
              <ellipse cx="4.5" cy="6" rx="1" ry="3" fill="var(--sp-paper)" />
            </svg>
          </span>
        </li>
        {items.map((item, index) => (
          <li key={index} className="sp-running-stitch-item" style={vars({ '--i': index })}>
            {item}
          </li>
        ))}
      </ol>
    </>
  );
}
