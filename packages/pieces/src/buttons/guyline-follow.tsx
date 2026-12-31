'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const WIDE = 252;
const HIGH = 92;
/** Where the line is made fast, at both ends. */
const FROM = 20;
const LINE = 66;
const SAG = 18;
/** Where the runner sits along the line: hanging loose, and pulled home. */
const LOOSE = 0.2;
const HOME = 0.8;

/** Where the line and its runner are for a given sag and place. */
function draw(sag: number, at: number): { line: string; runner: string } {
  const span = WIDE - FROM * 2;
  const x = FROM + span * at;
  const y = LINE + 4 * sag * at * (1 - at);
  const slope = (Math.atan2(4 * sag * (1 - 2 * at), span) * 180) / Math.PI;
  return { line: `M${FROM} ${LINE}Q${WIDE / 2} ${(LINE + sag * 2).toFixed(2)} ${WIDE - FROM} ${LINE}`, runner: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${slope.toFixed(2)})` };
}

const css = `
.sp-guyline-follow{position:relative;display:block;width:${WIDE}px;height:${HIGH}px;border-radius:16px;background:var(--sp-card);border:1.5px solid var(--sp-edge);font-size:19px;font-weight:700;transition:scale var(--sp-press),border-color 200ms}
.sp-guyline-follow:active{scale:.97}
.sp-guyline-follow[aria-pressed=true]{border-color:var(--sp-tone)}
.sp-guyline-follow[aria-pressed=true] .sp-guyline-follow-label{animation:sp-guyline-follow-jolt 360ms var(--sp-out) 190ms}
@keyframes sp-guyline-follow-jolt{30%{translate:0 -4px}65%{translate:0 1px}}
.sp-guyline-follow-label{position:absolute;inset-inline:8px;top:17px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sp-guyline-follow svg{position:absolute;inset:-1.5px;width:${WIDE}px;height:${HIGH}px;overflow:visible;pointer-events:none}
[dir=rtl] .sp-guyline-follow svg{scale:-1 1}
@media (prefers-reduced-motion:reduce){.sp-guyline-follow{transition:none}.sp-guyline-follow[aria-pressed=true] .sp-guyline-follow-label{animation:none}}
@media (forced-colors:active){.sp-guyline-follow[aria-pressed=true]{border-color:Highlight}}
`;

export interface GuylineFollowProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What it says before. */
  label?: string;
  /** What it says while following. */
  following?: string;
  /** Whether it starts out followed. */
  defaultPressed?: boolean;
  /** Called with the new state. */
  onPressedChange?: (pressed: boolean) => void;
}

/**
 * A follow button with a slack guy line under its label. Pressing slides the
 * runner down the line, which pulls it straight with a twang.
 */
export function GuylineFollow({ label = 'Follow', following = 'Following', defaultPressed = false, onPressedChange, onClick, className, type = 'button', ...props }: GuylineFollowProps) {
  const [pressed, setPressed] = useState(defaultPressed);
  const button = useRef<HTMLButtonElement>(null);
  const line = useRef<SVGPathElement>(null);
  const runner = useRef<SVGGElement>(null);
  const [springs] = useState(() => ({
    at: createSpring(defaultPressed ? HOME : LOOSE, { bounce: 0.18, duration: 260 }),
    // Barely damped, so a line that snaps tight keeps humming for a moment.
    sag: createSpring(defaultPressed ? 0 : SAG, { bounce: 0.88, duration: 190 }, 0.05),
    // What the drawing started as. It never changes in render, so React leaves the frames alone.
    first: draw(defaultPressed ? 0 : SAG, defaultPressed ? HOME : LOOSE),
  }));

  const wake = useFrame(button, (frame) => {
    const { at, sag } = springs;
    at.target = pressed ? HOME : LOOSE;
    // The line only comes tight once the runner is most of the way down.
    if (!pressed) sag.target = SAG;
    else if (at.value > 0.55 || frame.still) sag.target = 0;
    const now = draw(sag.step(frame), at.step(frame));
    line.current?.setAttribute('d', now.line);
    runner.current?.setAttribute('transform', now.runner);
    return !(at.resting && sag.resting);
  });
  // After the render, so a still picture for less motion shows the new state too.
  useEffect(() => wake(), [pressed, wake]);

  return (
    <>
      <Style name="guyline-follow">{css}</Style>
      <button
        {...props}
        ref={button}
        type={type}
        className={classes('sp sp-guyline-follow', className)}
        aria-pressed={pressed}
        onClick={(event) => {
          onClick?.(event);
          setPressed(!pressed);
          onPressedChange?.(!pressed);
        }}
      >
        <span className="sp-guyline-follow-label">{pressed ? following : label}</span>
        <svg viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true">
          <path ref={line} d={springs.first.line} fill="none" stroke="var(--sp-ink)" strokeWidth="2.500" strokeLinecap="round" />
          {[FROM, WIDE - FROM].map((x) => (
            <circle key={x} cx={x} cy={LINE} r="4.500" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="2.500" />
          ))}
          <g ref={runner} transform={springs.first.runner}>
            <rect x="-18" y="-8.500" width="36" height="17" rx="8.500" fill="var(--sp-tone)" />
            <circle cx="-8.500" r="3" fill="var(--sp-card)" />
            <circle cx="8.500" r="3" fill="var(--sp-card)" />
          </g>
        </svg>
      </button>
    </>
  );
}
