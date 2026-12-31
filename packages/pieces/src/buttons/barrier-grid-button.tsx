import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

// The window, and the three pictures folded into it. Each picture gets every
// third column of two pixels, and its chevrons stand 12 pixels further on.
const WIDE = 120;
const HIGH = 48;
const STRIPE = 2;
const FRAMES = 3;
const APART = 60;
// Where the shutter waits: far enough in to show one arrow whole, so the static beside it reads as more of them.
const PARKED = 62;

const hidden = ((): string => {
  let path = '';
  for (let x = 0; x < WIDE; x += STRIPE) {
    const frame = (x / STRIPE) % FRAMES;
    let from = -1;
    for (let y = 0; y <= HIGH; y += 1) {
      const along = x + 1 + Math.abs(y + 0.5 - HIGH / 2) - (frame * APART) / FRAMES;
      const ink = y < HIGH && ((along % APART) + APART) % APART < 23;
      if (ink && from < 0) from = y;
      if (!ink && from >= 0) {
        path += `M${x} ${from}h${STRIPE}v${y - from}h-${STRIPE}z`;
        from = -1;
      }
    }
  }
  return path;
})();

// lint-ok: physical - the window reads left to right and is mirrored as a whole
const css = `
.sp-barrier-grid-button{display:inline-flex;align-items:center;gap:18px;min-height:72px;padding-block:0;padding-inline:24px 12px;border:1px solid transparent;border-radius:16px;background:var(--sp-ink);color:var(--sp-paper);font-size:17px;font-weight:650;white-space:nowrap;transition:scale var(--sp-press)}
.sp-barrier-grid-button:active{scale:.97}
.sp-barrier-grid-button-window{position:relative;flex:none;width:${WIDE}px;height:${HIGH}px;overflow:clip;direction:ltr}
[dir=rtl] .sp-barrier-grid-button-window{scale:-1 1}
.sp-barrier-grid-button svg{fill:currentColor}
.sp-barrier-grid-button-shutter{position:absolute;inset:0;translate:${PARKED - WIDE}px 0;animation:sp-barrier-grid-button-across 600ms steps(${(WIDE - PARKED) / STRIPE}) forwards paused}
.sp-barrier-grid-button-shutter::before{content:'';position:absolute;top:0;bottom:0;left:-${STRIPE * FRAMES}px;width:${WIDE + STRIPE * FRAMES}px;background:repeating-linear-gradient(90deg,transparent 0 ${STRIPE}px,var(--sp-ink) ${STRIPE}px ${STRIPE * FRAMES}px);animation:sp-barrier-grid-button-walk 360ms steps(${FRAMES}) 600ms infinite paused}
.sp-barrier-grid-button-shutter::after{content:'';position:absolute;top:0;bottom:0;left:calc(100% - 4px);width:4px;border-radius:2px;background:var(--sp-tone)}
.sp-barrier-grid-button:is(:hover,:focus-visible) .sp-barrier-grid-button-shutter,.sp-barrier-grid-button:is(:hover,:focus-visible) .sp-barrier-grid-button-shutter::before{animation-play-state:running}
@keyframes sp-barrier-grid-button-across{to{translate:0 0}}
@keyframes sp-barrier-grid-button-walk{to{translate:${STRIPE * FRAMES}px 0}}
@media (prefers-reduced-motion:reduce){
.sp-barrier-grid-button{transition:none}
.sp-barrier-grid-button-shutter,.sp-barrier-grid-button-shutter::before{animation:none}
.sp-barrier-grid-button-shutter{translate:0 0}
}
@media (forced-colors:active){.sp-barrier-grid-button{border-color:ButtonText}}
`;

export interface BarrierGridButtonProps extends ComponentProps<'button'> {
  /** What the button does, in a word or two. */
  children: ReactNode;
}

/**
 * An optical toy on a button. Arrows hide in fine stripes beside the label, and
 * a striped shutter that slides across while you point makes them walk. Point
 * away and they stop mid step.
 */
export function BarrierGridButton({ children, className, type = 'button', ...props }: BarrierGridButtonProps) {
  return (
    <>
      <Style name="barrier-grid-button">{css}</Style>
      <button {...props} type={type} className={classes('sp sp-barrier-grid-button', className)}>
        {children}
        <span className="sp-barrier-grid-button-window" aria-hidden="true">
          <svg width={WIDE} height={HIGH}>
            <path d={hidden} />
          </svg>
          {/* lint-ok: physical - the window reads left to right and is mirrored as a whole */}
          <span className="sp-barrier-grid-button-shutter" />
        </span>
      </button>
    </>
  );
}
