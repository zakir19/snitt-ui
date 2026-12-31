'use client';

import { useEffect, useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

/** How far the tongue goes before it clicks in, in pixels. */
const TRAVEL = 170;
/** Faster than this and the reel locks, in pixels per millisecond. */
const YANK = 1.1;

// lint-ok: physical - the reel mark and the strap clip are centred or have their own right to left rule
const css = `
.sp-inertia-belt-button{--d:1;--x:0px;position:relative;display:grid;gap:6px;width:288px;padding:12px 12px 10px;border:1.5px solid var(--sp-edge);border-radius:16px;background:var(--sp-card);color:var(--sp-ink)}
[dir=rtl] .sp-inertia-belt-button{--d:-1}
.sp-inertia-belt-button-words{display:grid;text-align:center;line-height:1.25}
.sp-inertia-belt-button-words b{font-size:17px;font-weight:650}
.sp-inertia-belt-button-words small{font-size:13px;color:var(--sp-quiet)}
.sp-inertia-belt-button[data-locked] small{color:var(--sp-bad-ink);font-weight:650}
.sp-inertia-belt-button[data-done] small{color:var(--sp-good-ink);font-weight:650}
.sp-inertia-belt-button-lane{position:relative;height:48px}
.sp-inertia-belt-button-lane::before{content:'';position:absolute;top:23px;inset-inline:66px 48px;border-top:2px dashed var(--sp-line)}
.sp-inertia-belt-button-strap{position:absolute;top:13px;inset-inline-start:20px;width:${TRAVEL + 28}px;height:22px;background:repeating-linear-gradient(45deg,transparent 0 3px,color-mix(in oklab,var(--sp-paper) 22%,transparent) 3px 4.5px),linear-gradient(var(--sp-ink),var(--sp-ink));clip-path:inset(0 calc(100% - 22px - var(--x)) 0 0);transition:clip-path var(--sp-settle)}
.sp-inertia-belt-button-strap::after{content:'';position:absolute;inset:3px 0;border-block:1.5px dashed color-mix(in oklab,var(--sp-paper) 55%,transparent)}
[dir=rtl] .sp-inertia-belt-button-strap{clip-path:inset(0 0 0 calc(100% - 22px - var(--x)))}
.sp-inertia-belt-button-reel{position:absolute;z-index:1;inset-inline-start:0;top:4px;width:34px;height:40px;border-radius:9px;background:var(--sp-soft);border:1.5px solid var(--sp-edge)}
.sp-inertia-belt-button-reel::before{content:'';position:absolute;inset:9px 4px;border-radius:50%;background:radial-gradient(circle,var(--sp-soft) 0 3px,#0000 3.5px),linear-gradient(var(--sp-soft),var(--sp-soft)) 100% 50%/50% 2px no-repeat,repeating-radial-gradient(circle,var(--sp-ink) 0 5px,color-mix(in oklab,var(--sp-ink) 55%,var(--sp-soft)) 5px 7px);rotate:calc(var(--x)*3);transition:rotate var(--sp-settle)}
.sp-inertia-belt-button-reel::after{content:'';position:absolute;top:-6px;left:50%;width:9px;height:12px;margin-left:-4.5px;background:var(--sp-bad);clip-path:polygon(0 0,100% 0,50% 100%);translate:0 -5px;opacity:0;transition:translate var(--sp-press),opacity 100ms}
.sp-inertia-belt-button[data-locked] .sp-inertia-belt-button-reel::after{translate:0 4px;opacity:1}
.sp-inertia-belt-button-buckle{position:absolute;inset-inline-end:0;top:6px;width:42px;height:36px;border-radius:6px;border-start-end-radius:10px;border-end-end-radius:10px;background:var(--sp-ink)}
.sp-inertia-belt-button-buckle::before{content:'';position:absolute;inset-block:7px;inset-inline-end:7px;width:18px;border-radius:5px;background:var(--sp-bad);transition:translate var(--sp-pop)}
.sp-inertia-belt-button-buckle::after{content:'';position:absolute;inset-inline-start:0;top:11px;width:5px;height:14px;background:var(--sp-paper)}
.sp-inertia-belt-button-tongue{position:absolute;inset-inline-start:30px;top:2px;width:34px;height:44px;translate:calc(var(--d)*var(--x)) 0;cursor:grab;touch-action:none;transition:translate var(--sp-settle)}
[dir=rtl] .sp-inertia-belt-button-tongue svg{scale:-1 1}
.sp-inertia-belt-button-tongue svg{width:34px;height:44px}
.sp-inertia-belt-button[data-dragging] .sp-inertia-belt-button-tongue{cursor:grabbing;transition:none}
.sp-inertia-belt-button[data-dragging] .sp-inertia-belt-button-strap,.sp-inertia-belt-button[data-dragging] .sp-inertia-belt-button-reel::before{transition:none}
.sp-inertia-belt-button[data-locked] .sp-inertia-belt-button-lane{animation:sp-inertia-belt-button-jerk 380ms}
.sp-inertia-belt-button[data-done] .sp-inertia-belt-button-buckle{animation:sp-inertia-belt-button-click var(--sp-loose)}
@keyframes sp-inertia-belt-button-jerk{12%{translate:8px 0}28%{translate:-5px 0}46%{translate:3px 0}66%{translate:-2px 0}}
@keyframes sp-inertia-belt-button-click{30%{scale:1.14 .9}}
@media (prefers-reduced-motion:reduce){.sp-inertia-belt-button .sp-inertia-belt-button-lane,.sp-inertia-belt-button .sp-inertia-belt-button-buckle{animation:none}.sp-inertia-belt-button-strap,.sp-inertia-belt-button-tongue,.sp-inertia-belt-button-reel::before{transition:none!important}}
@media (forced-colors:active){.sp-inertia-belt-button-strap{background:CanvasText}.sp-inertia-belt-button-reel::before{border:2px solid CanvasText}.sp-inertia-belt-button-buckle{border:2px solid ButtonText}}
`;

export interface InertiaBeltButtonProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What fastening the belt confirms, such as “Cancel order 2041”. */
  children: ReactNode;
  /** Shown before and during the pull. */
  hint?: string;
  /** Shown when a yank has locked the reel. */
  locked?: string;
  /** Shown once it is buckled. */
  done?: string;
  /** Called when the tongue clicks into the buckle. */
  onConfirm?: () => void;
}

/**
 * A confirm control made like a seat belt. Draw the strap across with a steady
 * pull. A yank locks it short. With a keyboard, hold the arrow key.
 */
export function InertiaBeltButton({ children, hint = 'Pull the strap across, steadily', locked = 'Locked. Let go and pull slower', done = 'Confirmed', onConfirm, className, ...props }: InertiaBeltButtonProps) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [jammed, setJammed] = useState(false);
  const from = useRef({ pointer: 0, x: 0, last: 0, time: 0, speed: 0 });
  const finished = x >= TRAVEL;
  const percent = Math.round((x / TRAVEL) * 100);

  // A locked reel lets go a moment after you do.
  useEffect(() => {
    if (!jammed || dragging) return;
    const free = setTimeout(() => setJammed(false), 900);
    return () => clearTimeout(free);
  }, [jammed, dragging]);

  const move = (next: number): void => {
    const value = Math.max(0, Math.min(TRAVEL, next));
    setX(value);
    if (value === TRAVEL && !finished) {
      setDragging(false);
      onConfirm?.();
    }
  };
  const release = (): void => {
    setDragging(false);
    if (!finished) setX(0);
  };
  const drag = (event: PointerEvent<HTMLElement>): void => {
    if (!dragging || jammed) return;
    const sign = event.currentTarget.closest('[dir=rtl]') ? -1 : 1;
    const start = from.current;
    const at = event.clientX * sign;
    // Smoothed, so one uneven event is not taken for a yank.
    start.speed = start.speed * 0.5 + ((at - start.last) / Math.max(12, event.timeStamp - start.time)) * 0.5;
    start.last = at;
    start.time = event.timeStamp;
    if (start.speed > YANK) setJammed(true);
    else move(start.x + at - start.pointer);
  };

  return (
    <>
      <Style name="inertia-belt-button">{css}</Style>
      <div {...props} className={classes('sp sp-inertia-belt-button', className)} style={{ ...props.style, ...vars({ '--x': `${x}px` }) }} data-dragging={(dragging && !jammed) || undefined} data-locked={jammed || undefined} data-done={finished || undefined}>
        <span className="sp-inertia-belt-button-words">
          <b>{children}</b>
          <small role="status">{finished ? done : jammed ? locked : hint}</small>
        </span>
        <div className="sp-inertia-belt-button-lane">
          <span className="sp-inertia-belt-button-reel" aria-hidden="true" />
          <span className="sp-inertia-belt-button-strap" aria-hidden="true" />
          <span className="sp-inertia-belt-button-buckle" aria-hidden="true" />
          <span
            className="sp-inertia-belt-button-tongue"
            data-grab=""
            role="slider"
            tabIndex={0}
            aria-label={typeof children === 'string' ? children : hint}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={finished ? done : `${percent}%`}
            onPointerDown={(event) => {
              if (finished || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              const at = event.clientX * (event.currentTarget.closest('[dir=rtl]') ? -1 : 1);
              from.current = { pointer: at, x, last: at, time: event.timeStamp, speed: 0 };
              setDragging(true);
              setJammed(false);
            }}
            onPointerMove={drag}
            onPointerUp={release}
            onPointerCancel={release}
            onBlur={release}
            onKeyDown={(event) => {
              const forward = event.currentTarget.closest('[dir=rtl]') ? 'ArrowLeft' : 'ArrowRight';
              const back = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
              if (event.key === forward || event.key === 'ArrowUp') move(x + TRAVEL / 10);
              else if (event.key === back || event.key === 'ArrowDown') move(x - TRAVEL / 10);
              else if (event.key === 'Escape' || event.key === 'Home') setX(0);
              // Jumping straight to the end is a yank.
              else if (event.key === 'End' && !finished) setJammed(true);
              else return;
              event.preventDefault();
            }}
          >
            <svg viewBox="0 0 34 44" aria-hidden="true">
              <path fill="var(--sp-edge)" d="M14 14h12q7 0 7 8t-7 8H14Z" />
              <rect x="1.5" y="6" width="18" height="32" rx="5" fill="var(--sp-tone)" />
              <path stroke="var(--sp-on-tone)" strokeWidth="2" strokeLinecap="round" d="M6 17h9M6 22h9M6 27h9" />
              <rect x="23" y="19" width="6" height="6" rx="1.5" fill="var(--sp-card)" />
            </svg>
          </span>
        </div>
      </div>
    </>
  );
}
