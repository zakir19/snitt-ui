'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { scaleOf } from '../kit/pointer.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-landing-shadow{display:grid;gap:10px;width:min(100%,520px);container-type:inline-size}
.sp-landing-shadow-board{position:relative;display:grid;grid-template-columns:repeat(var(--count),minmax(0,1fr));gap:12px;height:210px}
.sp-landing-shadow-slot{display:flex;align-items:end;padding:10px 12px;border-radius:14px;border:1.5px dashed var(--sp-edge);font-size:14px;color:var(--sp-quiet);font-weight:550}
.sp-landing-shadow-slot[data-aim]{color:var(--sp-ink)}
.sp-landing-shadow :is(.sp-landing-shadow-shade,.sp-landing-shadow-card){position:absolute;top:6px;inset-inline-start:calc((100% + 12px)/var(--count)*var(--at) + 6px);width:calc((100% + 12px)/var(--count) - 24px);height:146px;border-radius:10px}
.sp-landing-shadow-shade{background:light-dark(rgb(24 28 44/.34),rgb(0 0 0/.62));opacity:calc(1 - var(--far)*.62);scale:calc(1 + var(--far)*.32);filter:blur(calc(var(--far)*15px));transition:inset-inline-start var(--sp-move),scale 90ms linear,filter 90ms linear,opacity 90ms linear}
.sp-landing-shadow-shade:not([data-on]){opacity:0;transition:opacity 90ms}
.sp-landing-shadow-card{display:grid;align-content:start;padding:10px clamp(7px,2.4cqi,12px);overflow-wrap:anywhere;font-size:clamp(14px,3.4cqi,16px);background:var(--sp-card);border:1px solid var(--sp-line);text-align:start;line-height:1.3;cursor:grab;touch-action:pan-y;user-select:none;translate:var(--x) var(--y);transition:inset-inline-start var(--sp-move),translate var(--sp-move),scale 140ms var(--sp-out),rotate 140ms var(--sp-out)}
.sp-landing-shadow-card[data-held]{cursor:grabbing;scale:1.05;rotate:-1.5deg;z-index:1;transition:inset-inline-start var(--sp-move),translate 0s,scale 140ms var(--sp-out),rotate 140ms var(--sp-out)}
@media (prefers-reduced-motion:reduce){.sp-landing-shadow :is(.sp-landing-shadow-shade,.sp-landing-shadow-card){transition:none}}
`;

export interface LandingShadowProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** What the card says. */
  children: ReactNode;
  /** The name of the card, for screen readers. */
  label: string;
  /** The places it can go. */
  slots: readonly string[];
  /** Where it lies at first, counted from 0. */
  defaultSlot?: number;
  /** Called when it has been put down somewhere else. */
  onSlotChange?: (slot: number) => void;
}

/** A card you carry throws its shadow on the place where it will land, not under your hand. Wide and soft from high up, it tightens to the card's own outline as you come down on it. */
export function LandingShadow({ children, label, slots, defaultSlot = 0, onSlotChange, className, style, ...props }: LandingShadowProps) {
  const [slot, setSlot] = useState(defaultSlot);
  const [held, setHeld] = useState<{ x: number; y: number; aim: number; far: number } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const grip = useRef({ x: 0, y: 0 });

  const put = (next: number): void => {
    if (next !== slot) onSlotChange?.(next);
    setSlot(next);
  };
  const move = (event: PointerEvent): void => {
    if (!held || !board.current) return;
    const scale = scaleOf(board.current);
    const [x, y] = [(event.clientX - grip.current.x) / scale, (event.clientY - grip.current.y) / scale];
    const step = (board.current.offsetWidth + 12) / slots.length;
    const across = getComputedStyle(board.current).direction === 'rtl' ? -x : x;
    const aim = Math.max(0, Math.min(slots.length - 1, Math.round(slot + across / step)));
    // How far it still has to come down: nothing on the spot, all of it half a place away.
    const off = Math.hypot(across - (aim - slot) * step, y) / (step * 0.62);
    setHeld({ x, y, aim, far: Math.min(1, off) });
  };
  const drop = (): void => {
    if (held) put(held.aim);
    setHeld(null);
  };
  const keys = (event: KeyboardEvent<HTMLElement>): void => {
    const forward = getComputedStyle(event.currentTarget).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const by = event.key === forward ? 1 : ['ArrowLeft', 'ArrowRight'].includes(event.key) ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    put(Math.max(0, Math.min(slots.length - 1, slot + by)));
  };

  return (
    <>
      <Style name="landing-shadow">{css}</Style>
      <div {...props} className={classes('sp sp-landing-shadow', className)} style={{ ...vars({ '--count': slots.length }), ...style }}>
        <div ref={board} className="sp-landing-shadow-board">
          {slots.map((name, index) => (
            <span key={name} className="sp-landing-shadow-slot" data-aim={index === (held?.aim ?? slot) || undefined}>
              {name}
            </span>
          ))}
          <span className="sp-landing-shadow-shade" data-on={held ? '' : undefined} style={vars({ '--at': held?.aim ?? slot, '--far': (held?.far ?? 0).toFixed(3) })} />
          <div
            className="sp-landing-shadow-card"
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={1}
            aria-valuemax={slots.length}
            aria-valuenow={(held?.aim ?? slot) + 1}
            aria-valuetext={slots[held?.aim ?? slot]}
            data-held={held ? '' : undefined}
            style={vars({ '--at': slot, '--x': `${held?.x ?? 0}px`, '--y': `${held?.y ?? 0}px` })}
            onKeyDown={keys}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              grip.current = { x: event.clientX, y: event.clientY };
              setHeld({ x: 0, y: 0, aim: slot, far: 0 });
            }}
            onPointerMove={move}
            onPointerUp={drop}
            onPointerCancel={() => setHeld(null)}
          >
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
