'use client';

import { useEffect, useEffectEvent, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useHold } from '../kit/hold.ts';
import { useFrame } from '../kit/live.ts';
import { noise } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

/** The wax after `share` of the press: it grows, and its rim gets more uneven as it is squeezed out. */
function blob(share: number): string {
  const points = Array.from({ length: 48 }, (_, i) => {
    const angle = (i / 48) * Math.PI * 2;
    // Sampled on a circle, so the rim closes without a seam.
    const lump = noise(Math.cos(angle) * 2.6 + 9, Math.sin(angle) * 2.6 + 9) - 0.5;
    const radius = 25 + share * 9 + lump * (5 + share * 15);
    return `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
}

/** The mark in the seal: two peaks over a line. */
const MARK = 'M-14 7L-5-9L1 1L5-5L14 7ZM-11 13H11';

// The stamp waits clear above the wax, so both are seen.
const css = `
.sp-wax-seal-submit{position:relative;display:flex;align-items:center;gap:12px;width:min(100%,312px);height:104px;padding:0;padding-inline:20px 108px;border-radius:14px;background:var(--sp-card);border:1px solid transparent;box-shadow:inset 0 0 0 1.5px var(--sp-edge);text-align:start;font-size:17px;font-weight:700;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.sp-wax-seal-submit small{display:block;font-size:13px;font-weight:500;color:var(--sp-quiet)}
.sp-wax-seal-submit svg{position:absolute;inset-inline-end:14px;top:8px;width:88px;height:88px;overflow:visible;pointer-events:none}
.sp-wax-seal-submit-mark{opacity:0;transition:opacity 80ms}
.sp-wax-seal-submit[data-set] .sp-wax-seal-submit-mark{opacity:1;transition-delay:40ms}
.sp-wax-seal-submit-seal{translate:0 -58px;scale:1.15;opacity:0;transition:translate 380ms var(--sp-out),scale 380ms var(--sp-out),opacity 240ms 60ms}
.sp-wax-seal-submit[data-held] .sp-wax-seal-submit-seal{translate:0 0;scale:1;opacity:1;transition:translate 260ms cubic-bezier(.5,0,.7,1),scale 260ms,opacity 80ms}
.sp-wax-seal-submit[data-held] .sp-wax-seal-submit-seal path,.sp-wax-seal-submit[data-held] .sp-wax-seal-submit-seal ellipse{translate:0 3px;transition:translate 700ms 260ms cubic-bezier(.4,0,.6,1)}
.sp-wax-seal-submit:not([data-held]):not([data-set]) .sp-wax-seal-submit-seal{translate:0 -38px;scale:1.04;opacity:1}
.sp-wax-seal-submit[data-set] .sp-wax-seal-submit-wax{animation:sp-wax-seal-submit-set var(--sp-loose)}
@keyframes sp-wax-seal-submit-set{0%{scale:.94}}
@media (prefers-reduced-motion:reduce){.sp-wax-seal-submit-seal,.sp-wax-seal-submit[data-held] .sp-wax-seal-submit-seal{transition:opacity 150ms}.sp-wax-seal-submit[data-set] .sp-wax-seal-submit-wax{animation:none}}
@media (forced-colors:active){.sp-wax-seal-submit{border-color:ButtonText}.sp-wax-seal-submit path{stroke:CanvasText}}
`;

export interface WaxSealSubmitProps extends Omit<ComponentProps<'button'>, 'children' | 'onSubmit'> {
  /** What gets sealed and sent. */
  children: ReactNode;
  /** The line that says how. */
  hint?: string;
  /** What it says once the seal is set. */
  done?: string;
  /** How long to hold, in milliseconds. */
  duration?: number;
  /** Called when the seal is set. */
  onSubmit?: () => void;
}

/**
 * Hold to submit. A seal sinks into a pool of soft wax that squeezes out in an
 * uneven rim, and lifts by itself to leave the mark set.
 */
export function WaxSealSubmit({ children, hint = 'Press and hold', done = 'Sealed and sent', duration = 1000, onSubmit, className, type = 'button', ...props }: WaxSealSubmitProps) {
  const [held, setHeld] = useState(false);
  const [set, setSet] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wax = useRef<SVGPathElement>(null);
  const share = useRef(0);

  const wake = useFrame(button, ({ delta, still }) => {
    if (set) share.current = 1;
    else if (held) share.current = still ? 0.6 : Math.min(1, share.current + (delta * 1000) / duration);
    // Let go too soon and the wax draws back.
    else share.current = still ? 0 : Math.max(0, share.current - delta * 3);
    wax.current?.setAttribute('d', blob(1 - (1 - share.current) ** 2));
    return !set && (held || share.current > 0);
  });
  const seal = useEffectEvent(() => {
    setSet(true);
    setHeld(false);
    onSubmit?.();
  });
  // A timer decides, so the hold takes as long with less motion as with more.
  useEffect(() => {
    wake();
    if (!held) return;
    const timer = setTimeout(seal, duration);
    return () => clearTimeout(timer);
  }, [held, set, duration, wake]);
  const hold = useHold({
    onStart: () => {
      // Pressing a sealed one takes a fresh sheet.
      if (set) {
        share.current = 0;
        setSet(false);
      } else setHeld(true);
    },
    onEnd: () => setHeld(false),
  });

  return (
    <>
      <Style name="wax-seal-submit">{css}</Style>
      <button {...props} {...hold} ref={button} type={type} className={classes('sp sp-wax-seal-submit', className)} data-held={held || undefined} data-set={set || undefined} onContextMenu={(event) => event.preventDefault()}>
        <span>
          {set ? done : children}
          {!set && <small>{hint}</small>}
        </span>
        <svg viewBox="-44 -44 88 88" aria-hidden="true">
          <g className="sp-wax-seal-submit-wax">
            <path ref={wax} d={blob(0)} fill="var(--sp-5)" />
            <circle r="21" fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="2.500" />
            <g className="sp-wax-seal-submit-mark" fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
              <path d={MARK} stroke="#000" strokeOpacity=".4" transform="translate(1.2 1.2)" />
              <path d={MARK} stroke="#fff" strokeOpacity=".75" />
            </g>
          </g>
          {/* The stamp itself: a brass foot, a collar and a turned wooden grip. */}
          <g className="sp-wax-seal-submit-seal" stroke="var(--sp-ink)" strokeWidth="2" strokeLinejoin="round">
            <path d="M-22-3V5C-22 10-12 13 0 13S22 10 22 5V-3Z" fill="color-mix(in oklab,var(--sp-2) 75%,#000)" />
            <ellipse cy="-3" rx="22" ry="8" fill="var(--sp-2)" />
            <path d="M-6-4L-5-22C-14-28-15-46 0-46S14-28 5-22L6-4C3-1-3-1-6-4Z" fill="var(--sp-ink)" />
            <path d="M-7-37C-6-40-3-42 0-42" fill="none" stroke="var(--sp-card)" strokeLinecap="round" />
            <path d="M-7-10H7" stroke="var(--sp-2)" strokeWidth="4" />
          </g>
        </svg>
        <span role="status" className="sp-sr">
          {set ? done : ''}
        </span>
      </button>
    </>
  );
}
