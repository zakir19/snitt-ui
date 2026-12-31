'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import { useFrame } from '../kit/live.ts';
import { Style, classes } from '../kit/style.tsx';

const WIDTH = 260;
const STRING = 88;
const FROM = 16;
const TO = WIDTH - 16;

const css = `
.sp-piano-damper-button{position:relative;display:block;width:${WIDTH}px;height:116px;border:1px solid transparent;border-radius:14px;background:var(--sp-ink);color:var(--sp-paper);font-size:17px;font-weight:650;touch-action:manipulation;user-select:none;transition:scale var(--sp-press)}
.sp-piano-damper-button:active{scale:.98}
.sp-piano-damper-button-label{position:absolute;inset-inline:12px;top:17px;text-align:center}
.sp-piano-damper-button svg{position:absolute;inset:-1px;pointer-events:none}
.sp-piano-damper-button-string{fill:none;stroke:var(--sp-paper);stroke-width:2;stroke-linecap:round}
.sp-piano-damper-button-blur{fill:var(--sp-paper);opacity:.3}
.sp-piano-damper-button-pin{fill:var(--sp-paper)}
.sp-piano-damper-button-damper{translate:0 0;transition:translate 190ms linear(0,.7 25%,1.14 45%,.94 62%,1.03 80%,1)}
.sp-piano-damper-button[data-held] .sp-piano-damper-button-damper{translate:0 -16px;transition:translate var(--sp-pop)}
.sp-piano-damper-button-felt{fill:var(--sp-tone)}
.sp-piano-damper-button-wire{stroke:var(--sp-paper);stroke-width:2;opacity:.45}
.sp-piano-damper-button-wood{fill:var(--sp-paper);opacity:.75}
@media (prefers-reduced-motion:reduce){.sp-piano-damper-button,.sp-piano-damper-button-damper,.sp-piano-damper-button[data-held] .sp-piano-damper-button-damper{transition:none}}
@media (forced-colors:active){.sp-piano-damper-button{border-color:ButtonText}.sp-piano-damper-button-string{stroke:ButtonText}}
`;

/** A string held at both ends: its first three tones, added up. */
const shape = (amounts: readonly number[]): [number, number][] =>
  Array.from({ length: 49 }, (_, index) => {
    const at = index / 48;
    return [FROM + at * (TO - FROM), STRING + amounts.reduce((sum, amount, tone) => sum + amount * Math.sin(Math.PI * (tone + 1) * at), 0)];
  });

const path = (points: [number, number][]): string => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(2)}`).join('L')}`;
const REST = `M${FROM} ${STRING}H${TO}`;

export interface PianoDamperButtonProps extends ComponentProps<'button'> {
  /** What the button does, in a word or two. */
  children: ReactNode;
}

/**
 * A piano string runs under the label with a felt damper on it. Holding the
 * button lifts the damper and the string rings. Letting go stills it at once.
 */
export function PianoDamperButton({ children, className, type = 'button', onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, onKeyUp, onBlur, ...props }: PianoDamperButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  const line = useRef<SVGPathElement>(null);
  const blur = useRef<SVGPathElement>(null);
  const ring = useRef({ size: 0, phase: 0 });
  const [held, setHeld] = useState(false);

  const wake = useFrame(button, ({ delta, still }) => {
    const sound = ring.current;
    if (still) sound.size = 0;
    // Felt kills the sound in a tenth of a second. A free string dies slowly.
    sound.size *= Math.exp(-delta * (held ? 0.45 : 30));
    sound.phase += delta * 150;
    const size = sound.size < 0.15 ? 0 : sound.size;
    const amounts = [size * Math.cos(sound.phase), size * 0.3 * Math.cos(sound.phase * 2.1), size * 0.14 * Math.cos(sound.phase * 3.3)];
    line.current?.setAttribute('d', size ? path(shape(amounts)) : REST);
    // What the eye sees of a fast string: everywhere it has just been.
    const reach = shape([size]);
    const back = reach.map(([x, y]): [number, number] => [x, 2 * STRING - y]).reverse();
    blur.current?.setAttribute('d', size ? `${path(reach)}L${path(back).slice(1)}Z` : '');
    return size > 0 || held;
  });

  const strike = (): void => {
    ring.current = { size: 14, phase: 0 };
    setHeld(true);
    wake();
  };
  const damp = (): void => {
    setHeld(false);
    wake();
  };

  return (
    <>
      <Style name="piano-damper-button">{css}</Style>
      <button
        {...props}
        ref={button}
        type={type}
        className={classes('sp sp-piano-damper-button', className)}
        data-held={held || undefined}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (event.button === 0) strike();
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          damp();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          damp();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          damp();
        }}
        onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) strike();
        }}
        onKeyUp={(event) => {
          onKeyUp?.(event);
          damp();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          damp();
        }}
      >
        <span className="sp-piano-damper-button-label">{children}</span>
        <svg width={WIDTH} height="116" viewBox={`0 0 ${WIDTH} 116`} aria-hidden="true">
          {/* The wire that lifts the damper comes up from the keys, behind the string. */}
          <g className="sp-piano-damper-button-damper">
            <path className="sp-piano-damper-button-wire" d="M190 80v52" />
          </g>
          <path ref={blur} className="sp-piano-damper-button-blur" />
          <path ref={line} className="sp-piano-damper-button-string" d={REST} />
          <circle className="sp-piano-damper-button-pin" cx={FROM} cy={STRING} r="3.5" />
          <circle className="sp-piano-damper-button-pin" cx={TO} cy={STRING} r="3.5" />
          <g className="sp-piano-damper-button-damper">
            {/* A wooden head, and under it two wedges of felt that sit down around the string. */}
            <path className="sp-piano-damper-button-wood" d="M164 66q0-6 6-6h40q6 0 6 6v9h-52Z" />
            <path className="sp-piano-damper-button-felt" d="M166 75h48v12q0 4-4 4h-13l-7-7-7 7h-13q-4 0-4-4Z" />
          </g>
        </svg>
      </button>
    </>
  );
}
