'use client';

import { useRef, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-sagging-truck{display:inline-block;width:var(--size);aspect-ratio:4/3;border-radius:18px;background:var(--sp-card);color:var(--sp-ink);overflow:clip;transition:scale var(--sp-press)}
.sp-sagging-truck:active{scale:.96}
.sp-sagging-truck svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
[dir=rtl] .sp-sagging-truck svg{scale:-1 1}
.sp-sagging-truck-parcel{fill:var(--sp-tone-soft);stroke:var(--sp-tone);opacity:0}
.sp-sagging-truck-wheel{fill:var(--sp-card)}
.sp-sagging-truck-road{stroke:var(--sp-edge);stroke-width:1.6}
.sp-sagging-truck-puff{stroke:var(--sp-edge);stroke-width:1.8;opacity:0}
@media (prefers-reduced-motion:reduce){.sp-sagging-truck{transition:none}}
`;

export interface SaggingTruckProps extends ComponentProps<'button'> {
  /** Width in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** Called when the truck has left with the parcel. */
  onSent?: () => void;
}

/** A send button where a parcel drops onto the truck, the back sags under it and the truck drives off tail heavy. */
export function SaggingTruck({ size = 72, label = 'Ship the order', onSent, onClick, className, style, ...props }: SaggingTruckProps) {
  const truck = useRef<SVGGElement>(null);
  const chassis = useRef<SVGGElement>(null);
  const parcel = useRef<SVGGElement>(null);
  const wheels = useRef<SVGGElement>(null);
  const puff = useRef<SVGGElement>(null);
  const busy = useRef(false);

  const send = (): void => {
    if (busy.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onSent?.();
    busy.current = true;
    const all = { duration: 2400, easing: 'linear' };
    const at = (...moments: number[]): number[] => moments.map((ms) => ms / all.duration);
    // Falls faster and faster, then rides along on the bed.
    parcel.current?.animate(
      [
        { translate: '0px -40px', opacity: 1, scale: '1', easing: 'cubic-bezier(.45,0,1,.7)' },
        { translate: '0px 0px', scale: '1.14 .82' },
        { translate: '0px -3px', scale: '.96 1.05' },
        { translate: '0px 0px', scale: '1' },
        { translate: '0px 0px', opacity: 1, scale: '1' },
      ].map((frame, index) => ({ ...frame, offset: at(0, 300, 420, 520, 2400)[index] })),
      { duration: all.duration },
    );
    // The back sinks past where it will sit, bounces, and stays low. It rocks on the way out.
    chassis.current?.animate(
      { rotate: ['0deg', '0deg', '-9deg', '-2deg', '-7deg', '-4deg', '-5deg', '-8deg', '-2.500deg', '-6deg', '-3.500deg', '-4.500deg'], offset: at(0, 290, 420, 560, 700, 850, 960, 1100, 1280, 1460, 1650, 2400) },
      all,
    );
    truck.current?.animate(
      [
        { translate: '0px 0px', opacity: 1, offset: 0 },
        // It leans back before it gets going.
        { translate: '0px 0px', offset: at(900)[0], easing: 'ease-out' },
        { translate: '-3px 0px', offset: at(1050)[0], easing: 'cubic-bezier(.55,0,.85,.4)' },
        { translate: '66px 0px', opacity: 1, offset: at(1750)[0] },
        { translate: '66px 0px', opacity: 0, offset: at(1751)[0] },
        { translate: '-66px 0px', opacity: 0, offset: at(1800)[0] },
        { translate: '-66px 0px', opacity: 1, offset: at(1801)[0], easing: 'cubic-bezier(.2,.8,.3,1)' },
        { translate: '0px 0px', opacity: 1, offset: 1 },
      ],
      { duration: all.duration },
    );
    // The next truck comes in empty and level.
    parcel.current?.animate({ opacity: [0, 0], offset: [0, 1] }, { delay: 1750, duration: 650 });
    chassis.current?.animate({ rotate: ['0deg', '0deg', '1.500deg', '0deg'], offset: [0, 0.6, 0.85, 1] }, { delay: 1750, duration: 750 });
    wheels.current?.querySelectorAll('path').forEach((spoke) => spoke.animate({ rotate: ['0deg', '0deg', '900deg', '1440deg'], offset: at(0, 1000, 1750, 2400) }, all));
    puff.current?.animate({ opacity: [0, 0, 1, 0], translate: ['0px 0px', '0px 0px', '-4px -1px', '-11px -3px'], offset: [0, 0.65, 0.75, 1] }, { duration: 1600 });
    setTimeout(() => onSent?.(), 1750);
    setTimeout(() => (busy.current = false), 2500);
  };

  return (
    <>
      <Style name="sagging-truck">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={label}
        className={classes('sp sp-sagging-truck', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onClick={(event) => {
          onClick?.(event);
          send();
        }}
      >
        <svg viewBox="0 0 64 48" aria-hidden="true">
          <path className="sp-sagging-truck-road" d="M3 43h58" />
          <g ref={puff} className="sp-sagging-truck-puff">
            <path d="M8 38H4M9 34H6" />
          </g>
          <g ref={truck}>
            {/* The body pivots about the front axle, so the weight shows at the back. */}
            <g ref={chassis} style={{ transformOrigin: '48px 37px' }}>
              <g ref={parcel} className="sp-sagging-truck-parcel" style={{ transformOrigin: '23px 30px' }}>
                <rect x="15" y="15" width="17" height="15" rx="1.500" />
                <path d="M23.500 15v6" />
              </g>
              <path d="M9 24v8h29M9 32h-1" />
              <path d="M38 32V19a2 2 0 0 1 2-2h8.500a3 3 0 0 1 2.400 1.200l5 6.800a3 3 0 0 1 .6 1.800V32H38" />
              <path d="M43 22h6l3.500 5H43Z" strokeWidth="1.8" />
            </g>
            <g ref={wheels}>
              {[18, 48].map((x) => (
                <g key={x}>
                  <circle className="sp-sagging-truck-wheel" cx={x} cy="37" r="5.500" />
                  <path d={`M${x - 2} 37h4`} strokeWidth="1.8" style={{ transformOrigin: `${x}px 37px` }} />
                </g>
              ))}
            </g>
          </g>
        </svg>
      </button>
    </>
  );
}
