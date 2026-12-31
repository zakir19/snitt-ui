'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const LEAVES = 4;
/** The stack keeps this much of the width when the doors are pushed all the way back. */
const STACK = 0.16;

// lint-ok: physical - the picture is one physical object and its stage is always left to right
const css = `
.sp-bifold-doors{width:min(100%,380px);padding:9px 9px 14px;border-radius:12px;background:var(--sp-soft);border:1px solid var(--sp-line)}
.sp-bifold-doors-opening{position:relative;container-type:size;aspect-ratio:4/3;isolation:isolate}
.sp-bifold-doors-view{position:absolute;inset:0;overflow:hidden}
.sp-bifold-doors-view>*,.sp-bifold-doors-paint>*{width:100%;height:100%}
.sp-bifold-doors-swing{position:absolute;inset:0;perspective:1100px;pointer-events:none}
.sp-bifold-doors-leaf{position:absolute;top:0;left:0;width:${100 / LEAVES}%;height:100%;overflow:hidden;transform-origin:0 50%;backface-visibility:hidden;transition:transform var(--sp-press)}
.sp-bifold-doors-paint{position:absolute;top:0;width:${LEAVES * 100}%;height:100%}
.sp-bifold-doors-leaf::before{content:'';position:absolute;z-index:1;inset:0;box-shadow:inset 0 0 0 1.5px rgb(20 14 8/.6),inset 0 0 0 4px rgb(255 255 255/.28)}
.sp-bifold-doors-leaf::after{content:'';position:absolute;z-index:1;inset:0;opacity:var(--shade);transition:opacity var(--sp-press)}
.sp-bifold-doors-leaf:nth-child(odd)::after{background:linear-gradient(90deg,rgb(0 0 0/.3),rgb(0 0 0/.7))}
.sp-bifold-doors-leaf:nth-child(even)::after{background:linear-gradient(90deg,rgb(255 255 255/.18),rgb(0 0 0/.05) 60%,rgb(0 0 0/.4))}
.sp-bifold-doors-knob{position:absolute;top:50%;left:0;width:16px;height:16px;margin:-8px -24px;border-radius:50%;background:radial-gradient(circle at 36% 32%,#fff2bd,#c49532 55%,#6e4f0f);box-shadow:0 3px 5px rgb(0 0 0/.55);transition:translate var(--sp-press),scale var(--sp-press)}
.sp-bifold-doors-range{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize!important;touch-action:pan-y;appearance:none}
.sp-bifold-doors-range::-webkit-slider-thumb{appearance:none;width:44px;height:100%}
.sp-bifold-doors-range::-moz-range-thumb{width:44px;height:100%;border:0}
.sp-bifold-doors-opening:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:3px}
.sp-bifold-doors-opening:has(:hover,:focus-visible) .sp-bifold-doors-knob{scale:1.25}
.sp-bifold-doors-rail{height:3px;margin-top:6px;border-radius:2px;background:var(--sp-edge)}
@media (prefers-reduced-motion:reduce){.sp-bifold-doors *{transition:none!important}}
@media (forced-colors:active){.sp-bifold-doors-knob{background:ButtonText}.sp-bifold-doors-leaf{border:1px solid ButtonText}}
`;

export interface BifoldDoorsProps extends Omit<ComponentProps<'div'>, 'children' | 'defaultValue'> {
  /** The old picture, painted on the doors. It should fill a box four wide and three high. */
  before: ReactNode;
  /** The new picture behind them. */
  after: ReactNode;
  /** How far open the doors stand at first, from 0 to 100. */
  defaultOpen?: number;
  /** Name of the slider. */
  label?: string;
}

/** Folding doors with the old picture painted on them. Drag the knob and they fold into a stack, with the new picture behind. */
export function BifoldDoors({ before, after, defaultOpen = 0, label = 'Fold the doors open', className, ...props }: BifoldDoorsProps) {
  const [open, setOpen] = useState(defaultOpen);
  // The knob stands where the free edge of the doors is, so the finger and the joinery never part.
  const reach = 1 - (open / 100) * (1 - STACK);
  const turn = Math.acos(reach);
  const sin = Math.sin(turn);

  return (
    <>
      <Style name="bifold-doors">{css}</Style>
      <div {...props} className={classes('sp sp-bifold-doors', className)} dir="ltr">
        <div className="sp-bifold-doors-opening">
          <div className="sp-bifold-doors-view">{after}</div>
          <div className="sp-bifold-doors-swing" aria-hidden="true" inert>
            {Array.from({ length: LEAVES }, (_, index) => {
              const odd = index % 2;
              const x = ((index * reach * 100) / LEAVES).toFixed(3);
              const z = ((odd * sin * 100) / LEAVES).toFixed(3);
              return (
                <div
                  key={index}
                  className="sp-bifold-doors-leaf"
                  style={{ transform: `translate3d(${x}cqw,0,${z}cqw) rotateY(${((odd ? 1 : -1) * turn).toFixed(4)}rad)`, ['--shade' as string]: sin.toFixed(3) }}
                >
                  <div className="sp-bifold-doors-paint" style={{ left: `${-index * 100}%` }}>
                    {before}
                  </div>
                </div>
              );
            })}
          </div>
          <span className="sp-bifold-doors-knob" aria-hidden="true" style={{ translate: `${(reach * 100).toFixed(3)}cqw 0` }} />
          <input
            type="range"
            className="sp-bifold-doors-range"
            aria-label={label}
            aria-valuetext={`${Math.round(open)}%`}
            min={0}
            max={100}
            step={1}
            value={reach * 100}
            onChange={(event) => setOpen((100 - Math.max(STACK * 100, Number(event.target.value))) / (1 - STACK))}
          />
        </div>
        <div className="sp-bifold-doors-rail" aria-hidden="true" />
      </div>
    </>
  );
}
