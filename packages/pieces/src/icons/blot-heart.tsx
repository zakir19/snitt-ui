'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

/** One half of the heart, brushed by hand, with the crease at x = 50. */
const HALF = 'M51.6 25C47 13 34 7 23 11C10 16 7 29 11 41C15 54 29 63 39 72C43 76 47 81 51.6 83Z';
/** Where paint squeezes out when the page is pressed shut: x, y, two radii, turn. */
const SPLATS = [[9, 15, 3.6, 2.6, 35], [3, 24, 1.3, 1.3, 0], [14, 66, 3.4, 1.8, -40], [33, 82, 2.2, 3.4, 30], [38, 89, 1.1, 1.1, 0], [39, 5, 1.6, 2.4, -20]] as const;

const css = `
.sp-blot-heart{position:relative;display:block;width:var(--size);aspect-ratio:10/9;border-radius:12px;will-change:scale;transition:scale var(--sp-press)}
.sp-blot-heart:active{scale:.97}
.sp-blot-heart-stage{position:absolute;inset:0;perspective:700px}
.sp-blot-heart-half,.sp-blot-heart-flap{position:absolute;inset-block:0;width:50%}
.sp-blot-heart-half{left:0;background:var(--sp-card);border:1px solid var(--sp-line);border-inline-end:0;border-radius:3px 0 0 3px;overflow:clip} /* lint-ok: physical - the painted half is the left one in every language */
.sp-blot-heart-flap{left:50%;transform-origin:0 50%;transform-style:preserve-3d} /* lint-ok: physical - the flap hinges on the crease */
.sp-blot-heart-face{position:absolute;inset:0;backface-visibility:hidden;border:1px solid var(--sp-line);background:var(--sp-card);border-radius:0 3px 3px 0}
.sp-blot-heart-back{rotate:y 180deg;border-radius:3px 0 0 3px;background:linear-gradient(90deg,var(--sp-card),var(--sp-soft))}
.sp-blot-heart svg{width:100%;height:100%;overflow:visible;fill:var(--sp-bad)}
.sp-blot-heart-crease{position:absolute;inset-block:6px;left:calc(50% - .5px);border-left:1px dashed var(--sp-edge);opacity:.55} /* lint-ok: physical - the crease is in the middle */
.sp-blot-heart-gloss{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;opacity:.6;transition:opacity 300ms}
.sp-blot-heart-print,.sp-blot-heart-splat{opacity:0;transition:opacity 200ms}
.sp-blot-heart-splat{scale:.2;transform-box:fill-box;transform-origin:50% 50%}
.sp-blot-heart[aria-pressed=true] .sp-blot-heart-print{opacity:1;transition:opacity 0s 420ms}
.sp-blot-heart[aria-pressed=true] .sp-blot-heart-splat{opacity:1;scale:1;transition:opacity 0s 440ms,scale var(--sp-pop) 440ms}
.sp-blot-heart[aria-pressed=true] .sp-blot-heart-gloss{opacity:0;transition-delay:420ms}
@media (prefers-reduced-motion:reduce){.sp-blot-heart{transition:none}.sp-blot-heart[aria-pressed=true] *{transition:none}}
@media (forced-colors:active){.sp-blot-heart svg{fill:CanvasText}.sp-blot-heart-face,.sp-blot-heart-half{border:1px solid CanvasText}}
`;

export interface BlotHeartProps extends ComponentProps<'button'> {
  /** Width in pixels. */
  size?: number;
  /** What liking it does, for screen readers. */
  label?: string;
  /** Whether it starts printed. */
  defaultPressed?: boolean;
  /** Called when a press likes or unlikes it. */
  onPressedChange?: (pressed: boolean) => void;
}

/** A like button as a blot painting: half a heart is painted, and folding the page prints the other half. */
export function BlotHeart({ size = 72, label = 'Like', defaultPressed = false, onPressedChange, onClick, className, style, ...props }: BlotHeartProps) {
  const [pressed, setPressed] = useState(defaultPressed);
  const flap = useRef<HTMLSpanElement>(null);
  const page = useRef<HTMLButtonElement>(null);
  const id = useId();

  const press = (): void => {
    setPressed(!pressed);
    onPressedChange?.(!pressed);
    if (pressed) return;
    animate(flap.current, { rotate: ['y 0deg', 'y -180deg', 'y -180deg', 'y 0deg'], offset: [0, 0.4, 0.55, 1], easing: ['cubic-bezier(.55,0,.8,.5)', 'linear', 'cubic-bezier(.3,.1,.2,1)'] }, { duration: 950 });
    // The hand presses the closed page down.
    animate(page.current, { scale: ['1', '1.05 .93', '1'] }, { spring: 'loose', delay: 380 });
  };

  const paint = (mirror: boolean) => (
    <svg viewBox={mirror ? '50 0 50 90' : '0 0 50 90'} preserveAspectRatio="none" aria-hidden="true">
      <g transform={mirror ? 'matrix(-1 0 0 1 100 0)' : undefined}>
        <g className={mirror ? 'sp-blot-heart-print' : undefined}>
          {/* The print is thinner than the painting, and thinner still in patches. */}
          <path d={HALF} opacity={mirror ? 0.72 : 1} filter={`url(#${id}wet)`} />
          {mirror && <path d={HALF} filter={`url(#${id}thin)`} />}
          {!mirror && <path className="sp-blot-heart-gloss" d="M19 38C17 27 23 19 32 19" />}
        </g>
        <g filter={`url(#${id}wet)`}>
          {SPLATS.map(([x, y, rx, ry, turn]) => (
            <ellipse key={`${x} ${y}`} className="sp-blot-heart-splat" cx={x} cy={y} rx={rx} ry={ry} style={{ rotate: `${turn}deg` }} opacity={mirror ? 0.75 : 1} />
          ))}
        </g>
      </g>
    </svg>
  );

  return (
    <>
      <Style name="blot-heart">{css}</Style>
      <button {...props} ref={page} type="button" aria-label={label} aria-pressed={pressed} className={classes('sp sp-blot-heart', className)} style={{ ['--size' as string]: `${size}px`, ...style }} onClick={(event) => { onClick?.(event); press(); }}>
        <span className="sp-blot-heart-half">{paint(false)}</span>
        <span className="sp-blot-heart-crease" />
        <span className="sp-blot-heart-stage">
          <span ref={flap} className="sp-blot-heart-flap">
            <span className="sp-blot-heart-face">{paint(true)}</span>
            <span className="sp-blot-heart-face sp-blot-heart-back" />
          </span>
        </span>
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0 }}>
          {/* Wet paint has a wandering edge. The print took less of it, in patches. */}
          <filter id={`${id}wet`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id={`${id}thin`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="shape" />
            <feTurbulence type="fractalNoise" baseFrequency="0.13" numOctaves="3" seed="8" />
            <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6" />
            <feComposite in="shape" operator="in" />
          </filter>
        </svg>
      </button>
    </>
  );
}
