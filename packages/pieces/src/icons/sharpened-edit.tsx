'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-sharpened-edit{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:22%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press),background-color 200ms}
.sp-sharpened-edit:active{scale:.94}
.sp-sharpened-edit[aria-pressed=true]{background:var(--sp-tone-soft)}
.sp-sharpened-edit svg{width:92%;height:92%;overflow:visible;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
[dir=rtl] .sp-sharpened-edit svg{scale:-1 1}
.sp-sharpened-edit-wood{fill:var(--sp-card)}
.sp-sharpened-edit-stub,.sp-sharpened-edit-point{transition:opacity 120ms}
.sp-sharpened-edit-point{opacity:0}
.sp-sharpened-edit[aria-pressed=true] .sp-sharpened-edit-stub{opacity:0;transition:opacity 0s 620ms}
.sp-sharpened-edit[aria-pressed=true] .sp-sharpened-edit-point{opacity:1;transition:opacity 0s 620ms}
.sp-sharpened-edit-sharpener{opacity:0}
/* Two strokes, one inside the other, make a ribbon with two edges. */
.sp-sharpened-edit-curl{stroke:var(--sp-tone);stroke-width:4.8;opacity:0;stroke-dasharray:100;stroke-dashoffset:100}
.sp-sharpened-edit-curl path+path{stroke:var(--sp-tone-soft);stroke-width:1.6}
@media (prefers-reduced-motion:reduce){.sp-sharpened-edit,.sp-sharpened-edit[aria-pressed] *{transition:none}}
@media (forced-colors:active){.sp-sharpened-edit[aria-pressed=true]{outline:2px solid Highlight}}
`;

/** A shaving: it leaves the slot sideways and winds in on itself as it grows. */
const CURL = `M35 36H40${Array.from({ length: 48 }, (_, index) => {
  const part = index / 47;
  const angle = part * Math.PI * 3.6 - Math.PI / 2;
  const radius = 7.5 * (1 - 0.7 * part);
  return `L${(40 + Math.cos(angle) * radius).toFixed(2)} ${(43.5 + Math.sin(angle) * radius).toFixed(2)}`;
}).join('')}`;

export interface SharpenedEditProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** Whether editing starts switched on. */
  defaultPressed?: boolean;
  /** Called when a press starts or ends editing. */
  onPressedChange?: (pressed: boolean) => void;
}

/** An edit button that sharpens its pencil first: it twists in a sharpener, sheds a curl and comes out to a point. */
export function SharpenedEdit({ size = 48, label = 'Edit', defaultPressed = false, onPressedChange, onClick, className, style, ...props }: SharpenedEditProps) {
  const [pressed, setPressed] = useState(defaultPressed);
  const pencil = useRef<SVGGElement>(null);
  const facets = useRef<SVGGElement>(null);
  const sharpener = useRef<SVGGElement>(null);
  const curl = useRef<SVGGElement>(null);
  const clip = useId();

  const sharpen = (): void => {
    const time = { duration: 1100, easing: 'linear' };
    // Up and upright, into the hole, two twists, out again.
    animate(pencil.current, { rotate: ['45deg', '0deg', '0deg', '0deg', '0deg', '0deg', '45deg'], translate: ['0px 0px', '0px -6px', '0px -2px', '0px -1px', '0px -1px', '0px -6px', '0px 0px'], offset: [0, 0.17, 0.27, 0.45, 0.62, 0.76, 1] }, time);
    // The sides of a six sided pencil pass by as it turns.
    animate(facets.current, { translate: ['0px 0px', '0px 0px', '24px 0px', '24px 0px'], offset: [0, 0.27, 0.66, 1] }, time);
    animate(sharpener.current, { opacity: [0, 1, 1, 0], scale: ['.6', '1', '1', '.8'], offset: [0, 0.16, 0.7, 0.86] }, time);
    animate(curl.current, { strokeDashoffset: ['100', '100', '0', '0', '0'], opacity: [0, 1, 1, 1, 0], translate: ['0px 0px', '0px 0px', '0px 0px', '1px 1px', '3px 6px'], rotate: ['0deg', '0deg', '0deg', '6deg', '28deg'], offset: [0, 0.18, 0.56, 0.78, 1] }, { duration: 1500, easing: 'linear' });
  };

  return (
    <>
      <Style name="sharpened-edit">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        className={classes('sp sp-sharpened-edit', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onClick={(event) => {
          onClick?.(event);
          setPressed(!pressed);
          onPressedChange?.(!pressed);
          if (!pressed) sharpen();
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <g ref={pencil} style={{ rotate: '45deg', transformOrigin: '24px 24px' }}>
            <clipPath id={clip}>
              <rect x="18" y="5" width="12" height="25" />
            </clipPath>
            <path d="M18 30V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v22" />
            <path d="M18 11h12" />
            <g clipPath={`url(#${clip})`} strokeWidth="1.6">
              <g ref={facets}>
                {[-26, -18, -10, -2, 6].map((shift) => (
                  <path key={shift} d={`M${22 + shift} 11v19`} />
                ))}
              </g>
            </g>
            {/* Worn blunt until it has been through the sharpener. */}
            <path className="sp-sharpened-edit-stub sp-sharpened-edit-wood" d="M18 30l3.500 6q2.500 2.500 5 0l3.500-6z" />
            <g className="sp-sharpened-edit-point">
              <path className="sp-sharpened-edit-wood" d="M18 30l6 14 6-14z" />
              <path d="M22.300 40L24 44l1.700-4z" fill="currentColor" strokeWidth="1.6" />
            </g>
          </g>
          <g ref={sharpener} className="sp-sharpened-edit-sharpener" style={{ transformOrigin: '24px 35px' }}>
            <rect x="12" y="29" width="24" height="15" rx="3" fill="var(--sp-soft)" />
            <path d="M18 29q6 5 12 0" />
            <circle cx="30" cy="37.500" r="2" strokeWidth="1.8" />
          </g>
          <g ref={curl} className="sp-sharpened-edit-curl" style={{ transformOrigin: '40px 43.5px' }}>
            <path d={CURL} pathLength="100" />
            <path d={CURL} pathLength="100" />
          </g>
        </svg>
      </button>
    </>
  );
}
