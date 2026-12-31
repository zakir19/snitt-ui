'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

/** Where the lever stops on each click, in degrees. */
const CLICKS = [-32, -62, -90, -116];

/** The counter's figures, 3 by 5. Drawn, because text in an icon would have to be part of its name. */
const FIGURES = ['M0 0H3V5H0Z', 'M.5 1L2 0V5', 'M0 0H3V2.5H0V5H3', 'M0 0H3V5H0M0 2.5H3', 'M0 0V2.5H3M3 0V5', 'M3 0H0V2.5H3V5H0', 'M3 0H0V5H3V2.5H0', 'M0 0H3L1 5', 'M0 0H3V5H0ZM0 2.5H3', 'M3 2.5H0V0H3V5H0'];
/** Two figures as one path, moved down to a row of the reel. */
const figures = (frame: number, row: number) =>
  [Math.floor(frame / 10) % 10, frame % 10].map((figure, place) => (
    <path key={place} className="sp-wound-camera-digit" transform={`translate(${1.7 + place * 3.4} ${row}) scale(.8)`} d={FIGURES[figure]} />
  ));

const css = `
.sp-wound-camera{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:22%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-wound-camera:active{scale:.95}
.sp-wound-camera>svg{width:84%;height:84%;overflow:visible;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
[dir=rtl] .sp-wound-camera-body{scale:-1 1;transform-origin:24px 24px}
[dir=rtl] .sp-wound-camera-counter{translate:-27px 0}
.sp-wound-camera-lever{stroke:var(--sp-tone);stroke-width:3.2;transform-origin:34px 11px}
.sp-wound-camera-notches{stroke:var(--sp-tone);stroke-width:2}
.sp-wound-camera-notches path{opacity:0}
.sp-wound-camera-blade{fill:currentColor;stroke:none;scale:0;transform-origin:22px 27px}
.sp-wound-camera-digit{stroke-width:1.2}
@media (prefers-reduced-motion:reduce){.sp-wound-camera{transition:none}}
`;

export interface WoundCameraProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** The frame the counter starts on. */
  start?: number;
  /** Called as the shutter closes, with the number of the frame taken. */
  onShot?: (frame: number) => void;
}

/** A shutter button shaped as a film camera: it clicks, then the lever is thumbed round and the frame counter turns over. */
export function WoundCamera({ size = 48, label = 'Take a photo', start = 11, onShot, onClick, className, style, ...props }: WoundCameraProps) {
  const [frame, setFrame] = useState(start);
  const lever = useRef<SVGGElement>(null);
  const blade = useRef<SVGCircleElement>(null);
  const flash = useRef<SVGGElement>(null);
  const reel = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const notches = useRef<SVGGElement>(null);

  const shoot = (): void => {
    setFrame(frame + 1);
    onShot?.(frame);
    for (const part of [lever.current, reel.current]) part?.getAnimations().forEach((old) => old.cancel());
    animate(blade.current, { scale: ['0', '1', '1', '0'], offset: [0, 0.3, 0.6, 1] }, { duration: 220 });
    animate(flash.current, { opacity: [0, 1, 0], scale: ['.5', '1', '1.25'] }, { duration: 300 });
    animate(body.current, { translate: ['0px 0px', '0px 1.500px', '0px 0px'] }, { duration: 160 });
    // Out in four clicks of the ratchet, a short rest, then the spring throws it home.
    const keys = [0, ...CLICKS].flatMap((turn, index) => (index ? [{ rotate: `${turn - 6}deg`, offset: 0.1 + index * 0.13 - 0.04 }, { rotate: `${turn}deg`, offset: 0.1 + index * 0.13 }] : [{ rotate: '0deg', offset: 0.1 }]));
    lever.current?.animate(
      matchMedia('(prefers-reduced-motion: reduce)').matches ? [] : [{ rotate: '0deg', offset: 0 }, ...keys, { rotate: '-116deg', offset: 0.7 }, { rotate: '14deg', offset: 0.82 }, { rotate: '-6deg', offset: 0.91 }, { rotate: '0deg', offset: 1 }],
      { duration: 1050, delay: 160 },
    );
    Array.from(notches.current?.children ?? []).forEach((notch, index) => {
      // The lever's run is 1050 ms, and each click is 13% of it.
      animate(notch, { opacity: [1, 1, 0] }, { duration: 600, delay: 160 + 1050 * (0.23 + index * 0.13) });
    });
    // The counter only moves once the winding is under way.
    animate(reel.current, { translate: ['0px 0px', '0px 0px', '0px -3px', '0px -3px', '0px -9px'], offset: [0, 0.3, 0.45, 0.65, 1] }, { duration: 650, delay: 160, fill: 'backwards' });
  };

  return (
    <>
      <Style name="wound-camera">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={label}
        className={classes('sp sp-wound-camera', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onClick={(event) => {
          onClick?.(event);
          shoot();
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <g ref={body}>
            <g className="sp-wound-camera-body">
              <rect x="4" y="15" width="40" height="28" rx="6" />
              <path d="M14 15l3-6h10l3 6" />
              <circle cx="22" cy="29" r="9" />
              <circle ref={blade} className="sp-wound-camera-blade" cx="22" cy="29" r="9" style={{ transformOrigin: '22px 29px' }} />
              <circle cx="22" cy="29" r="3.500" strokeWidth="1.8" />
              {/* One small mark for each click of the ratchet, left behind by the lever. */}
              <g ref={notches} className="sp-wound-camera-notches">
                {CLICKS.map((turn) => (
                  <path key={turn} d="M48 11h2.500" style={{ rotate: `${turn}deg`, transformOrigin: '34px 11px' }} />
                ))}
              </g>
              <g ref={lever} className="sp-wound-camera-lever">
                <path d="M34 11h11" />
                <circle cx="45" cy="11" r="2.800" fill="var(--sp-tone)" />
              </g>
              <path d="M30.500 15v-4h7v4" />
              <g ref={flash} stroke="var(--sp-tone)" style={{ opacity: 0, transformOrigin: '10px 8px' }}>
                <path d="M10 1v4M3 4l3 3M2 11h4M17 4l-3 3" />
              </g>
            </g>
            {/* The counter is not mirrored, so its figures stay readable. It only changes sides. */}
            <g className="sp-wound-camera-counter">
              <rect x="33" y="19" width="9" height="9" rx="2" strokeWidth="1.6" />
              <svg x="33" y="19.500" width="9" height="8" viewBox="0 0 9 8" overflow="hidden">
                <g ref={reel} style={{ translate: '0px -9px' }}>
                  {figures(frame - 1, 2)}
                  {figures(frame, 11)}
                </g>
              </svg>
            </g>
          </g>
        </svg>
      </button>
    </>
  );
}
