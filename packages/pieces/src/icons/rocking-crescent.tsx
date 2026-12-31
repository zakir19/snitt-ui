'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** Where it sleeps: tipped back, but still plainly a crescent. */
const SLEEP = -18;
/** Each swing is smaller than the one before and takes longer: share of the time, degrees. */
const SWINGS = [[0, 0], [10, -62], [22, 12], [35, -46], [49, 2], [64, -34], [80, -9], [90, -23], [100, SLEEP]] as const;
// A round back rolls: it moves sideways as far as it turns.
const frames = SWINGS.map(([at, turn], index) => `${at}%{rotate:${turn}deg;translate:${index ? ((turn - SLEEP) * 0.18).toFixed(2) : 0}px 0}`).join('');

const css = `
.sp-rocking-crescent{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:22%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-rocking-crescent:active{scale:.94}
.sp-rocking-crescent svg{width:80%;height:80%;overflow:visible;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.sp-rocking-crescent-moon{transform-origin:24px 24px;fill:currentColor;fill-opacity:0;transition:rotate 320ms var(--sp-out),translate 320ms var(--sp-out),fill-opacity 160ms}
.sp-rocking-crescent-floor{stroke:var(--sp-edge);stroke-width:2;scale:0 1;transform-origin:24px 42px;transition:scale 200ms}
.sp-rocking-crescent-z{stroke:var(--sp-tone);stroke-width:2.4;opacity:0;translate:-3px 6px;transition:opacity 120ms,translate 120ms}
.sp-rocking-crescent[aria-pressed=true] .sp-rocking-crescent-moon{rotate:${SLEEP}deg;fill-opacity:1;animation:sp-rocking-crescent-rock 3s cubic-bezier(.45,.05,.55,.95) both}
.sp-rocking-crescent[aria-pressed=true] .sp-rocking-crescent-floor{scale:1;transition:scale var(--sp-move)}
.sp-rocking-crescent[aria-pressed=true] .sp-rocking-crescent-z{opacity:1;translate:0 0;transition:opacity 300ms 2.3s,translate 700ms var(--sp-out) 2.3s}
.sp-rocking-crescent[aria-pressed=true] .sp-rocking-crescent-z+.sp-rocking-crescent-z{transition-delay:2.75s}
@keyframes sp-rocking-crescent-rock{${frames}}
@media (prefers-reduced-motion:reduce){.sp-rocking-crescent,.sp-rocking-crescent[aria-pressed] *{transition:fill-opacity 150ms,opacity 150ms}.sp-rocking-crescent[aria-pressed=true] .sp-rocking-crescent-moon{animation:none}}
@media (forced-colors:active){.sp-rocking-crescent-moon{fill:ButtonText}}
`;

export interface RockingCrescentProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the setting for screen readers. */
  label?: string;
  /** Whether it starts switched on. */
  defaultPressed?: boolean;
  /** Called when a press switches it on or off. */
  onPressedChange?: (pressed: boolean) => void;
}

/** A do not disturb toggle: the moon tips into a cradle rock and dozes off at a slant. */
export function RockingCrescent({ size = 48, label = 'Do not disturb', defaultPressed = false, onPressedChange, onClick, className, style, ...props }: RockingCrescentProps) {
  const [pressed, setPressed] = useState(defaultPressed);
  return (
    <>
      <Style name="rocking-crescent">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        className={classes('sp sp-rocking-crescent', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onClick={(event) => {
          onClick?.(event);
          setPressed(!pressed);
          onPressedChange?.(!pressed);
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path className="sp-rocking-crescent-floor" d="M7 42h34" />
          <path className="sp-rocking-crescent-moon" d="M21.2 8.2A13.6 13.6 0 0 0 39.8 26.8A16 16 0 1 1 21.2 8.2Z" />
          <path className="sp-rocking-crescent-z" d="M31 15h5l-5 6h5" />
          <path className="sp-rocking-crescent-z" d="M39 5h4l-4 5h4" />
        </svg>
      </button>
    </>
  );
}
