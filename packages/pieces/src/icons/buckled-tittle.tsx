'use client';

import { useRef, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-buckled-tittle{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:50%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-buckled-tittle:active{scale:.95}
.sp-buckled-tittle svg{width:84%;height:84%;overflow:visible;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.sp-buckled-tittle-stem{stroke-width:4.6}
.sp-buckled-tittle-dot{fill:var(--sp-tone);stroke:none}
@media (prefers-reduced-motion:reduce){.sp-buckled-tittle{transition:none}}
`;

const FOOT = 36;
const TOP = 21;
const REST = 13.5;
const RADIUS = 3;
const LAND = 0.2;
const FLICK = 0.78;
const HOME = 1.18;

/** The top of the stem and how far its middle bows out, at a second after the dot lets go. */
function stem(time: number): { top: number; bow: number } {
  if (time < LAND) return { top: TOP, bow: 0 };
  // Under the weight it gives way, and wobbles while it holds.
  if (time < FLICK - 0.1) {
    const since = time - LAND;
    const give = 1 - Math.exp(-since * 14) * Math.cos(since * 24);
    return { top: TOP + give * 3.5, bow: give * 4 };
  }
  // Snaps straight, overshoots upward and rings.
  const since = time - (FLICK - 0.1);
  const left = Math.exp(-since * 9) * Math.cos(since * 30);
  return { top: TOP + 3.5 * left - (since < 0.3 ? Math.sin((since / 0.3) * Math.PI) * 2 : 0), bow: 4 * left };
}

/** Where the dot is, and how flat. */
function dot(time: number): { x: number; y: number; squash: number } {
  const seat = TOP - RADIUS - 2.3;
  if (time < LAND) return { x: 24, y: REST + (seat - REST) * (time / LAND) ** 2, squash: 0 };
  const { top, bow } = stem(time);
  if (time < FLICK) return { x: 24 + bow * 0.25, y: top - RADIUS - 2.3, squash: Math.max(0, 0.38 - (time - LAND) * 1.3) };
  // Thrown: up past its place, then down into it.
  const part = Math.min(1, (time - FLICK) / (HOME - FLICK));
  const fall = REST + (seat - REST) * (1 - part) ** 2;
  const after = time - HOME;
  return { x: 24, y: fall - Math.sin(part * Math.PI) * 6 - (after > 0 ? Math.abs(Math.sin(after * 16)) * Math.exp(-after * 9) * 2.4 : 0), squash: after > 0 ? Math.exp(-after * 16) * 0.3 : -Math.sin(part * Math.PI) * 0.12 };
}

export interface BuckledTittleProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
}

/** An information button: the dot falls on its stem, which buckles, springs straight and flicks it back. */
export function BuckledTittle({ size = 48, label = 'More information', onPointerEnter, onFocus, onClick, className, style, ...props }: BuckledTittleProps) {
  const box = useRef<HTMLButtonElement>(null);
  const line = useRef<SVGPathElement>(null);
  const point = useRef<SVGEllipseElement>(null);
  const from = useRef<number>(undefined);
  const wanted = useRef(false);

  const wake = useFrame(box, ({ time, still }) => {
    if (!wanted.current) return false;
    from.current ??= time;
    const now = still ? 9 : time - from.current;
    const done = now > HOME + 0.5;
    const { top, bow } = stem(done ? 0 : now);
    const at = done ? { x: 24, y: REST, squash: 0 } : dot(now);
    line.current?.setAttribute('d', `M24 ${FOOT}Q${(24 + bow * 2).toFixed(2)} ${((FOOT + top) / 2).toFixed(2)} ${(24 + bow * 0.2).toFixed(2)} ${top.toFixed(2)}`);
    point.current?.setAttribute('cx', at.x.toFixed(2));
    point.current?.setAttribute('cy', at.y.toFixed(2));
    point.current?.setAttribute('rx', (RADIUS * (1 + at.squash)).toFixed(2));
    point.current?.setAttribute('ry', (RADIUS * (1 - at.squash)).toFixed(2));
    if (done) wanted.current = false;
    return !done;
  });

  const drop = (): void => {
    if (wanted.current) return;
    wanted.current = true;
    from.current = undefined;
    wake();
  };

  return (
    <>
      <Style name="buckled-tittle">{css}</Style>
      <button
        {...props}
        ref={box}
        type="button"
        aria-label={label}
        className={classes('sp sp-buckled-tittle', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          drop();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          drop();
        }}
        onClick={(event) => {
          onClick?.(event);
          drop();
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="21" />
          <path ref={line} className="sp-buckled-tittle-stem" d={`M24 ${FOOT}Q24 ${(FOOT + TOP) / 2} 24 ${TOP}`} />
          <ellipse ref={point} className="sp-buckled-tittle-dot" cx="24" cy={REST} rx={RADIUS} ry={RADIUS} />
        </svg>
      </button>
    </>
  );
}
