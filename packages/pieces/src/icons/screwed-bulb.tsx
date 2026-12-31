'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-screwed-bulb{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:22%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-screwed-bulb:active{scale:.95}
.sp-screwed-bulb svg{width:82%;height:82%;overflow:visible;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.sp-screwed-bulb-bulb{transition:translate var(--sp-move)}
.sp-screwed-bulb-glass{fill:light-dark(#ffcc33,#ffc933);fill-opacity:0;transition:fill-opacity 90ms}
.sp-screwed-bulb-wire{transition:stroke 90ms}
.sp-screwed-bulb-rays{stroke:light-dark(#e0a100,#ffc933);stroke-width:3;opacity:0;scale:.7;transform-origin:24px 16px;transition:opacity 90ms,scale 120ms}
.sp-screwed-bulb-thread{transition:translate var(--sp-move)}
.sp-screwed-bulb-shine{stroke-width:2.2;stroke:var(--sp-edge);transition:translate var(--sp-move),opacity 200ms}
.sp-screwed-bulb[aria-pressed=true] .sp-screwed-bulb-glass{fill-opacity:1}
.sp-screwed-bulb[aria-pressed=true] .sp-screwed-bulb-wire{stroke:light-dark(var(--sp-ink),#1c1a14)}
.sp-screwed-bulb[aria-pressed=true] .sp-screwed-bulb-shine{stroke:#fff}
.sp-screwed-bulb[aria-pressed=true] .sp-screwed-bulb-rays{opacity:1;scale:1;transition:opacity 90ms,scale var(--sp-loose)}
.sp-screwed-bulb-socket{fill:var(--sp-soft)}
@media (prefers-reduced-motion:reduce){.sp-screwed-bulb,.sp-screwed-bulb *{transition:fill-opacity 150ms,opacity 150ms}}
@media (forced-colors:active){.sp-screwed-bulb[aria-pressed=true] .sp-screwed-bulb-glass{fill:Highlight}}
`;

export interface ScrewedBulbProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** Called when it lights up or goes out. */
  onPressedChange?: (lit: boolean) => void;
}

/** A light switch you have to screw in: each press turns the bulb a quarter, and the fourth one lights it. */
export function ScrewedBulb({ size = 48, label = 'Light', onPressedChange, onClick, className, style, ...props }: ScrewedBulbProps) {
  const [turns, setTurns] = useState(0);
  const bulb = useRef<SVGGElement>(null);
  const glass = useRef<SVGPathElement>(null);
  const shine = useRef<SVGPathElement>(null);
  const wire = useRef<SVGPathElement>(null);
  const clip = useId();
  const lit = turns === 4;

  const turn = (): void => {
    const next = lit ? 0 : turns + 1;
    setTurns(next);
    if (lit || next === 4) onPressedChange?.(!lit);
    // The wrist gives a twist and the glass rocks with it.
    animate(bulb.current, { rotate: lit ? ['0deg', '7deg', '-3deg', '0deg'] : ['0deg', '-9deg', '4deg', '0deg'] }, { duration: 340, easing: 'ease-out' });
    // A highlight goes round the glass: out on one side, back in from the other.
    animate(shine.current, { translate: ['0px 0px', '13px 0px', '-3px 0px', '0px 0px'], opacity: [1, 0, 0, 1], offset: [0, 0.45, 0.55, 1] }, { duration: 420, easing: 'ease-in-out' });
    // The filament turns with the glass: seen edge on for a moment, twice.
    animate(wire.current, { scale: ['1 1', '.15 1', '1 1', '.15 1', '1 1'] }, { duration: 420, easing: 'ease-in-out' });
    for (const flicker of glass.current?.getAnimations() ?? []) flicker.cancel();
    // A loose contact: it catches for a moment.
    if (next === 3) animate(glass.current, { fillOpacity: [0, 0.9, 0, 0, 0.5, 0], offset: [0, 0.15, 0.3, 0.55, 0.65, 1] }, { duration: 520, delay: 200 });
  };

  return (
    <>
      <Style name="screwed-bulb">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={`${label}, turned in ${turns} of 4`}
        aria-pressed={lit}
        className={classes('sp sp-screwed-bulb', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onClick={(event) => {
          onClick?.(event);
          turn();
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <g className="sp-screwed-bulb-rays">
            <path d="M24 -.5v-1M7 16H3.500M41 16h3.500M11.500 4l-2.500-2.500M36.500 4L39 1.500M11 27l-2.500 2M37 27l2.500 2" />
          </g>
          <g className="sp-screwed-bulb-bulb" style={{ translate: `0px ${(turns - 4) * 1.2}px` }}>
            <g ref={bulb} style={{ transformOrigin: '24px 34px' }}>
              <path ref={glass} className="sp-screwed-bulb-glass" d="M19 32c0-6-8-8-8-16a13 13 0 0 1 26 0c0 8-8 10-8 16Z" />
              <path ref={wire} className="sp-screwed-bulb-wire" style={{ transformOrigin: '24px 24px' }} d="M21 32v-10l-2.500-4 2.750 2 2.750-3 2.750 3 2.750-2-2.500 4v10" strokeWidth="1.6" />
              <path ref={shine} className="sp-screwed-bulb-shine" d="M15.500 16.500a8.500 8.500 0 0 1 6-8.500" />
              <clipPath id={clip}>
                <rect x="17.500" y="32" width="13" height="12" />
              </clipPath>
              <path d="M19 32h10v8.500l-2.500 3h-5l-2.500-3Z" />
              <g clipPath={`url(#${clip})`}>
                {/* Each quarter turn, the thread runs on a step. */}
                <g className="sp-screwed-bulb-thread" style={{ translate: `0px ${turns * 3}px` }} strokeWidth="1.8">
                  {Array.from({ length: 9 }, (_, index) => (
                    <path key={index} d={`M18 ${19 + index * 3}l12 2.500`} />
                  ))}
                </g>
              </g>
            </g>
          </g>
          <path className="sp-screwed-bulb-socket" d="M14 39h20l-2 8a2 2 0 0 1-2 1.500H18a2 2 0 0 1-2-1.500Z" />
        </svg>
      </button>
    </>
  );
}
