'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { useHold } from '../kit/hold.ts';
import { Split } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-held-light{display:grid;gap:12px;justify-items:center;width:min(100%,320px);color:var(--sp-ink);text-align:center}
.sp-held-light-room{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:1;border-radius:16px;overflow:clip;isolation:isolate;background:var(--sp-soft);touch-action:manipulation;user-select:none;-webkit-touch-callout:none}
.sp-held-light-night,.sp-held-light-lamp{position:absolute;inset:0;opacity:0;transition:opacity 260ms}
.sp-held-light-night{background:#1b130c}
.sp-held-light-lamp{background:radial-gradient(circle at 50% 46%,#fffdf0 0,#ffdd8c 22%,rgb(255 170 60/.55) 40%,transparent 68%)}
.sp-held-light-print{position:relative;width:64%;aspect-ratio:4/5;padding:9px 9px 30px;background:#fbf8f0;border-radius:3px;rotate:-3deg;box-shadow:0 3px 8px rgb(0 0 0/.3);transition:scale var(--sp-move),rotate var(--sp-move),box-shadow 300ms}
.sp-held-light-photo{display:block;width:100%;height:100%;overflow:hidden;transition:filter 300ms}
.sp-held-light-photo>*{width:100%;height:100%}
.sp-held-light-through,.sp-held-light-back{position:absolute;inset:0;opacity:0;transition:opacity 200ms}
.sp-held-light-through{border-radius:inherit;background:radial-gradient(circle at 50% 46%,#fff4cf,#ffc86b 75%);mix-blend-mode:soft-light}
.sp-held-light-back{display:grid;place-items:center;padding:16px 18px;color:#3b2c1e;font:italic 600 21px/1.5 'Segoe Print','Bradley Hand','Comic Sans MS',cursive;scale:-1 1;rotate:4deg;mix-blend-mode:multiply;filter:blur(.5px);text-shadow:0 0 6px #fff3cf,0 0 10px #fff3cf}
.sp-held-light-room[data-held] .sp-held-light-night,.sp-held-light-room[data-held] .sp-held-light-lamp{opacity:1;transition-duration:520ms}
.sp-held-light-room[data-held] .sp-held-light-print{scale:1.08;rotate:0deg;box-shadow:0 0 44px 10px rgb(255 190 90/.65)}
.sp-held-light-room[data-held] .sp-held-light-photo{filter:brightness(1.35) saturate(.55) contrast(.7) sepia(.35)}
.sp-held-light-room[data-held] .sp-held-light-through{opacity:1;transition:opacity 500ms 100ms}
.sp-held-light-room[data-held] .sp-held-light-back{opacity:.92;transition:opacity 700ms 260ms}
.sp-held-light-copy{min-height:4.4em;margin:0;font-size:15px;line-height:1.45}
.sp-held-light-hint{display:block;color:var(--sp-quiet);font-size:13px;transition:visibility 0s 180ms}
.sp-held-light-word{opacity:0;translate:0 6px;transition:opacity 140ms,translate 140ms}
.sp-held-light[data-held] .sp-held-light-word{opacity:1;translate:0 0;transition:opacity 260ms calc(600ms + var(--i)*70ms),translate var(--sp-move) calc(600ms + var(--i)*70ms)}
.sp-held-light-stack{display:grid;justify-items:center}
.sp-held-light-stack>*{grid-area:1/1}
.sp-held-light[data-held] .sp-held-light-hint{visibility:hidden;transition:none}
@media (prefers-reduced-motion:reduce){.sp-held-light-print{transition:none}.sp-held-light-room[data-held] .sp-held-light-print{scale:1}.sp-held-light-word,.sp-held-light[data-held] .sp-held-light-word{translate:0 0}}
@media (forced-colors:active){.sp-held-light-room{border:2px solid ButtonText}.sp-held-light-back{forced-color-adjust:none}}
`;

export interface HeldLightProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The picture on the front of the print. It should fill a box four wide and five high. */
  children: ReactNode;
  /** What is pencilled on the back. */
  note: string;
  /** Name of the print as a button. */
  label?: string;
  /** Said under the print while the lamp is off. */
  hint?: string;
}

/** Hold the print and a lamp comes on behind it. The note on its back shows through, mirrored, and sets itself readably below. */
export function HeldLight({ children, note, label = 'Hold to the light', hint = 'Hold the print to the light.', className, ...props }: HeldLightProps) {
  const [held, setHeld] = useState(false);
  const hold = useHold({ onStart: () => setHeld(true), onEnd: () => setHeld(false) });

  return (
    <>
      <Style name="held-light">{css}</Style>
      <div {...props} className={classes('sp sp-held-light', className)} data-held={held || undefined}>
        <button type="button" className="sp-held-light-room" aria-label={label} aria-pressed={held} data-held={held || undefined} onContextMenu={(event) => event.preventDefault()} {...hold}>
          <span className="sp-held-light-night" />
          <span className="sp-held-light-lamp" />
          <span className="sp-held-light-print" dir="ltr">
            <span className="sp-held-light-photo" inert>
              {children}
            </span>
            <span className="sp-held-light-through" />
            <span className="sp-held-light-back" aria-hidden="true" dir="auto">
              {note}
            </span>
          </span>
        </button>
        <p className="sp-held-light-copy sp-held-light-stack">
          <span className="sp-held-light-hint">{hint}</span>
          <span>
            <Split by="word" className="sp-held-light-word">
              {note}
            </Split>
          </span>
        </p>
      </div>
    </>
  );
}
