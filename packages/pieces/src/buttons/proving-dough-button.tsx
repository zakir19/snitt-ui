'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

// lint-ok: physical - a dimple sits where the finger landed, whichever way the text runs
const css = `
.sp-proving-dough-button{--flour:light-dark(oklch(.91 .052 82),oklch(.4 .05 68));position:relative;isolation:isolate;display:inline-grid;place-items:center;min-width:240px;min-height:88px;padding:0 40px;overflow:clip;border:1px solid transparent;border-radius:46% 54% 48% 52%/62% 60% 40% 38%;background:radial-gradient(1.6px 1.2px at 17% 34%,var(--speck) 60%,transparent),radial-gradient(1.2px 1px at 23% 68%,var(--speck) 60%,transparent),radial-gradient(2px 1.5px at 78% 27%,var(--speck) 60%,transparent),radial-gradient(1px 1px at 84% 58%,var(--speck) 60%,transparent),radial-gradient(1.4px 1px at 64% 79%,var(--speck) 60%,transparent),radial-gradient(1px 1px at 38% 16%,var(--speck) 60%,transparent),radial-gradient(70% 90% at 42% 20%,light-dark(rgb(255 255 255/.6),rgb(255 235 200/.1)),transparent),var(--flour);--speck:light-dark(#fff,rgb(255 240 215/.34));box-shadow:inset 0 3px 6px light-dark(#fff,rgb(255 255 255/.14)),inset 0 -12px 18px light-dark(rgb(150 98 30/.24),rgb(0 0 0/.34));font-size:18px;font-weight:650;touch-action:manipulation;user-select:none;transition:scale var(--sp-loose)}
.sp-proving-dough-button-label{position:relative;z-index:1;transition:translate 1800ms var(--sp-out),scale 1800ms var(--sp-out)}
.sp-proving-dough-button[data-held] .sp-proving-dough-button-label{translate:var(--sink);scale:.95;transition:translate var(--sp-press),scale var(--sp-press)}
.sp-proving-dough-button:active,.sp-proving-dough-button[data-held]{scale:1.035 .93;transition:scale var(--sp-press)}
.sp-proving-dough-button-dimple{position:absolute;left:var(--x);top:var(--y);width:84px;height:64px;margin:-32px 0 0 -42px;border-radius:48% 52% 46% 54%/54% 46% 54% 46%;background:radial-gradient(closest-side,light-dark(rgb(90 70 40/.16),rgb(0 0 0/.3)),transparent);box-shadow:inset 5px 7px 11px light-dark(rgb(95 72 36/.34),rgb(0 0 0/.62)),inset -4px -5px 8px light-dark(rgb(255 255 255/.95),rgb(255 235 200/.2)),2px 3px 6px light-dark(rgb(255 255 255/.8),rgb(255 235 200/.08));pointer-events:none;animation:sp-proving-dough-button-sink 130ms var(--sp-out) both}
.sp-proving-dough-button-dimple[data-rising]{animation:sp-proving-dough-button-rise 2800ms linear both}
@keyframes sp-proving-dough-button-sink{from{scale:.35;opacity:0}}
@keyframes sp-proving-dough-button-rise{0%{scale:1;opacity:1;animation-timing-function:cubic-bezier(.2,.8,.4,1)}12%{scale:.86;opacity:.86;animation-timing-function:cubic-bezier(.45,.05,.55,.95)}100%{scale:.45;opacity:0}}
@media (prefers-reduced-motion:reduce){
.sp-proving-dough-button,.sp-proving-dough-button:active,.sp-proving-dough-button[data-held]{scale:none;transition:none}
.sp-proving-dough-button-label,.sp-proving-dough-button[data-held] .sp-proving-dough-button-label{translate:none;scale:none;transition:none}
.sp-proving-dough-button-dimple{animation:none}
.sp-proving-dough-button-dimple[data-rising]{animation:sp-proving-dough-button-fade 2000ms linear both}
}
@keyframes sp-proving-dough-button-fade{to{opacity:0}}
@media (forced-colors:active){.sp-proving-dough-button{border-color:ButtonText}}
`;

interface Dimple {
  id: number;
  x: number;
  y: number;
  rising: boolean;
}

export interface ProvingDoughButtonProps extends ComponentProps<'button'> {
  /** What the button does, in a word or two. */
  children: ReactNode;
}

/**
 * A button made of proving dough. A press leaves a dimple where the finger
 * landed, and it stays down as long as you hold, then slowly rises back.
 */
export function ProvingDoughButton({ children, className, style, type = 'button', onPointerDown, onKeyDown, onKeyUp, onPointerUp, onPointerLeave, onPointerCancel, onBlur, ...props }: ProvingDoughButtonProps) {
  const [dimples, setDimples] = useState<Dimple[]>([]);
  const next = useRef(0);

  const sink = (x: number, y: number): void => {
    next.current += 1;
    const id = next.current;
    // Six are plenty: the oldest has almost risen by then.
    setDimples((all) => [...all.slice(-5), { id, x, y, rising: false }]);
  };
  // The word sits on the dough, so it dips towards the newest dimple and rides back up with it.
  const last = dimples[dimples.length - 1];
  const dip = last ? `${((last.x - 50) * 0.08).toFixed(1)}px ${(2 + (last.y - 50) * 0.04).toFixed(1)}px` : '0 0';
  const release = (): void => setDimples((all) => (all.some((dimple) => !dimple.rising) ? all.map((dimple) => ({ ...dimple, rising: true })) : all));

  return (
    <>
      <Style name="proving-dough-button">{css}</Style>
      <button
        {...props}
        style={{ ...style, ...vars({ '--sink': dip }) }}
        type={type}
        className={classes('sp sp-proving-dough-button', className)}
        data-held={dimples.some((dimple) => !dimple.rising) || undefined}
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerDown?.(event);
          const box = event.currentTarget.getBoundingClientRect();
          if (event.button === 0) sink(((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100);
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          release();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          release();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          release();
        }}
        onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          // A key has no place, so presses wander around the middle.
          if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) sink(50 + ((next.current * 37) % 50) - 20, 52);
        }}
        onKeyUp={(event) => {
          onKeyUp?.(event);
          release();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          release();
        }}
      >
        {dimples.map((dimple) => (
          <span
            key={dimple.id}
            className="sp-proving-dough-button-dimple"
            aria-hidden="true"
            data-rising={dimple.rising || undefined}
            style={vars({ '--x': `${dimple.x}%`, '--y': `${dimple.y}%` })}
            onAnimationEnd={() => {
              if (dimple.rising) setDimples((all) => all.filter(({ id }) => id !== dimple.id));
            }}
          />
        ))}
        <span className="sp-proving-dough-button-label">{children}</span>
      </button>
    </>
  );
}
