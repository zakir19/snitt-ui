'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const ROWS = [20, 40, 60, 80];

/** Where the left edge of the cloth runs with so many buttons undone: at the top, at the fold, at the hem. */
const EDGES = [
  [50, 0, 50, 50],
  [30, 31, 50, 50],
  [19, 51, 50, 50],
  [10, 72, 50, 50],
  [9, 50, 15, 7],
] as const;

/** The edge at a given height, so a loose button rides on it. */
function edgeAt(open: number, y: number): number {
  const [top, fold, mid, hem] = EDGES[open]!;
  if (y <= fold) return top + (mid - top) * (y / fold);
  return mid + (hem - mid) * ((y - fold) / (100 - fold || 1));
}

/** The two halves are one shape and its mirror image, so every state has the same points and can glide. */
function shapes(open: number) {
  const [top, fold, mid, hem] = EDGES[open]!;
  // The turned back cloth stays a narrow strip, so it does not hide what was just uncovered.
  const lap = [0, 6, 7, 8, 5][open]!;
  const at = (x: number, y: number, side: number) => `${side ? 100 - x : x}% ${y}%`;
  return [0, 1].map((side) => ({
    cloth: `polygon(${[at(0, 0, side), at(top, 0, side), at(mid, fold, side), at(hem, 100, side), at(0, 100, side)].join()})`,
    band: `polygon(${[at(top - 5, 0, side), at(top, 0, side), at(mid, fold, side), at(hem, 100, side), at(hem - 5, 100, side), at(mid - 5, fold, side)].join()})`,
    lapel: `polygon(${[at(top, 0, side), at(top + (mid - top) * 0.72, fold * 0.72, side), at(Math.max(0, top + (mid - top) * 0.3 - lap * 1.5), fold * 0.42, side)].join()})`,
  }));
}

// lint-ok: physical - the picture is one physical object and its stage is always left to right
const css = `
.sp-unbutton-compare{display:grid;gap:10px;justify-items:center;width:min(100%,320px)}
.sp-unbutton-compare-stage{position:relative;container-type:size;width:100%;aspect-ratio:4/5;border-radius:14px;overflow:clip;isolation:isolate;background:var(--sp-soft)}
.sp-unbutton-compare-layer,.sp-unbutton-compare-layer>*{position:absolute;inset:0;width:100%;height:100%}
.sp-unbutton-compare-front{position:absolute;inset:0;filter:drop-shadow(0 3px 7px rgb(0 0 0/.45))}
.sp-unbutton-compare-half,.sp-unbutton-compare-band,.sp-unbutton-compare-lapel{position:absolute;inset:0;transition:clip-path var(--sp-settle)}
.sp-unbutton-compare-half>*{position:absolute;inset:0;width:100%;height:100%}
.sp-unbutton-compare-band{background:rgb(0 0 0/.13)}
.sp-unbutton-compare-lapel{background:linear-gradient(100deg,#d9d4c8,#f7f4ec 45%,#cfc9bb)}
.sp-unbutton-compare-hole{position:absolute;left:0;top:0;width:4px;height:20px;margin:-10px -2px;border-radius:3px;background:rgb(0 0 0/.55);box-shadow:0 0 0 2px rgb(255 255 255/.5);transition:translate var(--sp-settle)}
.sp-unbutton-compare-button{position:absolute;left:0;top:0;display:grid;place-items:center;width:44px;height:44px;margin:-22px;border-radius:50%;transition:translate var(--sp-settle)}
.sp-unbutton-compare-disc{width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 40% 36%,#1d1b18 0 2px,transparent 2.6px),radial-gradient(circle at 60% 64%,#1d1b18 0 2px,transparent 2.6px),radial-gradient(circle,#efe6d2 0 8px,#cbbd9d 9px,#f6efde 11px,#d6c9aa);box-shadow:0 2px 3px rgb(0 0 0/.5),0 0 0 1px rgb(0 0 0/.35);transition:rotate var(--sp-loose),scale var(--sp-press)}
.sp-unbutton-compare-button[aria-pressed=true] .sp-unbutton-compare-disc{rotate:135deg}
.sp-unbutton-compare-button:active .sp-unbutton-compare-disc{scale:.84}
.sp-unbutton-compare-button:is(:hover,:focus-visible) .sp-unbutton-compare-disc{scale:1.14}
.sp-unbutton-compare-tag{position:absolute;bottom:10px;padding:3px 9px;border-radius:6px;background:var(--sp-card);color:var(--sp-ink);font-size:12px;font-weight:600}
.sp-unbutton-compare-tag[data-side=before]{inset-inline-start:10px}
.sp-unbutton-compare-tag[data-side=after]{left:50%;translate:-50% 0;opacity:0;transition:opacity 200ms}
.sp-unbutton-compare-tag[data-side=after][data-on]{opacity:1}
@media (prefers-reduced-motion:reduce){.sp-unbutton-compare *{transition-property:opacity!important}}
@media (forced-colors:active){.sp-unbutton-compare-disc{border:2px solid ButtonText}}
`;

export interface UnbuttonCompareProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The old state. It is the shirt front that closes over the new one, and should fill its box. */
  before: ReactNode;
  /** The new state, underneath. It should fill the same box. */
  after: ReactNode;
  /** The word on the old picture. */
  beforeLabel?: string;
  /** The word on the new picture. */
  afterLabel?: string;
  /** Name of a button. `{n}` is its number from the top. */
  buttonLabel?: string;
}

/** Before and after as a shirt front: each button you undo lets one more stretch of cloth fall open, from the top down. */
export function UnbuttonCompare({ before, after, beforeLabel = 'Before', afterLabel = 'After', buttonLabel = 'Button {n}', className, ...props }: UnbuttonCompareProps) {
  const [open, setOpen] = useState(0);
  const halves = shapes(open);

  return (
    <>
      <Style name="unbutton-compare">{css}</Style>
      <div {...props} className={classes('sp sp-unbutton-compare', className)}>
        <div className="sp-unbutton-compare-stage" dir="ltr">
          <div className="sp-unbutton-compare-layer">{after}</div>
          <div className="sp-unbutton-compare-front">
            {halves.map((half, side) => (
              <div key={side}>
                <div className="sp-unbutton-compare-half" style={{ clipPath: half.cloth }} aria-hidden={side === 1 || undefined} inert={side === 1}>
                  {before}
                </div>
                <div className="sp-unbutton-compare-band" style={{ clipPath: half.band }} />
                <div className="sp-unbutton-compare-lapel" style={{ clipPath: half.lapel }} />
              </div>
            ))}
          </div>
          {ROWS.map((y, index) => {
            const loose = index < open;
            const x = loose ? edgeAt(open, y) : 50;
            return (
              <div key={y}>
                <span className="sp-unbutton-compare-hole" style={{ translate: `${loose ? 102.5 - x : 50}cqw ${y}cqh` }} />
                <button
                  type="button"
                  className="sp-unbutton-compare-button"
                  style={{ translate: `${loose ? x - 2.5 : 50}cqw ${y}cqh` }}
                  aria-label={buttonLabel.replace('{n}', String(index + 1))}
                  aria-pressed={loose}
                  // Undoing works from the top: a button further down takes the ones above with it.
                  onClick={() => setOpen(loose ? index : index + 1)}
                >
                  <span className="sp-unbutton-compare-disc" />
                </button>
              </div>
            );
          })}
          <span className="sp-unbutton-compare-tag" data-side="before">
            {beforeLabel}
          </span>
          <span className="sp-unbutton-compare-tag" data-side="after" data-on={open > 0 || undefined}>
            {afterLabel}
          </span>
        </div>
      </div>
    </>
  );
}
