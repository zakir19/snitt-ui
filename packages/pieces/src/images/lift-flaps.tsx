'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

export interface Flap {
  /** What it is called, such as "Pocket". */
  label: string;
  /** What is found under it, in a sentence. */
  note: string;
  /** Start edge, top edge, width and height, in percent of the picture. */
  area: readonly [x: number, y: number, width: number, height: number];
  /** The corner radius as CSS, to follow the shape of a collar or pocket. */
  radius?: string;
}

/** Puts a copy of the whole picture behind a small window, so it lines up with the picture around it. */
const crop = ([x, y, width, height]: Flap['area']) => ({
  left: `${(-x / width) * 100}%`,
  top: `${(-y / height) * 100}%`,
  width: `${10000 / width}%`,
  height: `${10000 / height}%`,
});

const css = `
.sp-lift-flaps{display:grid;gap:12px;width:min(100%,340px);justify-items:center}
.sp-lift-flaps-book{position:relative;width:100%;aspect-ratio:4/5;margin-top:14px;isolation:isolate}
.sp-lift-flaps-book>.sp-lift-flaps-picture{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;border-radius:14px}
.sp-lift-flaps-picture>*,.sp-lift-flaps-crop>*{width:100%;height:100%}
.sp-lift-flaps-crop{position:absolute;display:block}
.sp-lift-flaps-hole,.sp-lift-flaps-flap{position:absolute}
.sp-lift-flaps-hole{overflow:hidden;background:var(--sp-soft)}
.sp-lift-flaps-hole::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 5px 10px rgb(0 0 0/.45);transition:opacity 500ms}
.sp-lift-flaps-hole[data-open]::after{opacity:.6}
.sp-lift-flaps-lens{position:absolute;pointer-events:none;transition:filter var(--sp-loose)}
.sp-lift-flaps-lens:has(:hover,:focus-visible){filter:drop-shadow(0 6px 4px rgb(0 0 0/.35))}
.sp-lift-flaps-lens:has([aria-expanded=true]){filter:drop-shadow(0 -4px 5px rgb(0 0 0/.3))}
.sp-lift-flaps-flap{inset:0;display:block;width:100%;height:100%;pointer-events:auto;perspective:700px}
.sp-lift-flaps-leaf{position:absolute;inset:0;border-radius:inherit;transform-style:preserve-3d;transform-origin:50% 0;transition:transform var(--sp-loose)}
.sp-lift-flaps-face{position:absolute;inset:0;overflow:hidden;border-radius:inherit;backface-visibility:hidden}
.sp-lift-flaps-face::after{content:'';position:absolute;inset:0;border-radius:inherit;border:1.5px dashed rgb(0 0 0/.6);box-shadow:inset 0 0 0 1px rgb(255 255 255/.35)}
.sp-lift-flaps-back{display:grid;place-items:center;transform:rotateX(180deg);background:#f7f1e2;box-shadow:inset 0 0 0 1px #c9bd9f;color:#26231d;font-size:13px;font-weight:700}
.sp-lift-flaps-flap:is(:hover,:focus-visible) .sp-lift-flaps-leaf{transform:rotateX(24deg)}
.sp-lift-flaps-flap[aria-expanded=true] .sp-lift-flaps-leaf{transform:rotateX(142deg)}
.sp-lift-flaps-tab{position:absolute;bottom:5px;left:50%;translate:-50% 0;width:22px;height:5px;border-radius:3px;background:#fff;box-shadow:0 0 0 1px rgb(0 0 0/.5)}
.sp-lift-flaps-note{min-height:2.8em;margin:0;text-align:center;font-size:14px;line-height:1.4;color:var(--sp-ink)}
@media (prefers-reduced-motion:reduce){.sp-lift-flaps-leaf{transition:opacity 200ms}.sp-lift-flaps-flap .sp-lift-flaps-leaf.sp-lift-flaps-leaf{transform:none}.sp-lift-flaps-flap[aria-expanded=true] .sp-lift-flaps-leaf{opacity:0}}
@media (forced-colors:active){.sp-lift-flaps-face{border:2px solid ButtonText}}
`;

export interface LiftFlapsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The picture you see first. It should fill a box four wide and five high. */
  children: ReactNode;
  /** The picture of what is inside, drawn on the same box so the two line up. */
  inside: ReactNode;
  /** The flaps that are cut into the picture. */
  flaps: readonly Flap[];
  /** Said under the picture while every flap is shut. */
  hint?: string;
}

/** A picture with flaps cut into it. Each one lifts on its upper hinge and shows the detail underneath. */
export function LiftFlaps({ children, inside, flaps, hint = 'Lift a flap to look inside.', className, ...props }: LiftFlapsProps) {
  const [open, setOpen] = useState<readonly string[]>([]);
  const latest = flaps.find((flap) => flap.label === open.at(-1));

  return (
    <>
      <Style name="lift-flaps">{css}</Style>
      <div {...props} className={classes('sp sp-lift-flaps', className)}>
        <div className="sp-lift-flaps-book" dir="ltr">
          <div className="sp-lift-flaps-picture">{children}</div>
          {flaps.map((flap) => {
            const [x, y, width, height] = flap.area;
            const lifted = open.includes(flap.label);
            const place = { left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%`, borderRadius: flap.radius ?? '4px 4px 14px 14px' };
            return (
              <div key={flap.label}>
                <div className="sp-lift-flaps-hole" style={place} data-open={lifted || undefined} aria-hidden="true" inert>
                  <span className="sp-lift-flaps-crop" style={crop(flap.area)}>
                    {inside}
                  </span>
                </div>
                <div className="sp-lift-flaps-lens" style={{ ...place, zIndex: lifted ? 2 : 1 }}>
                  <button
                    type="button"
                    className="sp-lift-flaps-flap"
                    style={{ borderRadius: place.borderRadius }}
                    aria-label={flap.label}
                    aria-expanded={lifted}
                    onClick={() => setOpen((list) => (lifted ? list.filter((label) => label !== flap.label) : [...list, flap.label]))}
                  >
                    <span className="sp-lift-flaps-leaf">
                      <span className="sp-lift-flaps-face" aria-hidden="true">
                        <span className="sp-lift-flaps-crop" style={crop(flap.area)} inert>
                          {children}
                        </span>
                        <span className="sp-lift-flaps-tab" />
                      </span>
                      <span className="sp-lift-flaps-face sp-lift-flaps-back" aria-hidden="true">
                        <span>{flap.label}</span>
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <p className="sp-lift-flaps-note" role="status">
          {latest?.note ?? hint}
        </p>
      </div>
    </>
  );
}
