'use client';

import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useHold } from '../kit/hold.ts';
import { createRandom } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const random = createRandom(7);
/** Where each speck of chalk starts along the line, how far it flies and how big it is. */
const DUST = Array.from({ length: 26 }, (_, index) => ({
  at: (index + random()) / 26,
  x: (random() - 0.5) * 30,
  y: -(6 + random() * 30),
  size: 1.5 + random() * 3,
}));

/** Half the string, and how far its middle is pulled up, in pixels. */
const HALF = 128;
const LIFT = 26;
const TURN = `${((Math.atan(LIFT / HALF) * 180) / Math.PI).toFixed(2)}deg`;
const LONGER = (Math.hypot(HALF, LIFT) / HALF).toFixed(4);

// lint-ok: physical - a taut string has two ends, not a start and an end
const css = `
.sp-chalk-line-button{position:relative;display:block;width:272px;padding:0 0 52px;border:1px solid transparent;color:var(--sp-paper);font-size:17px;font-weight:650;touch-action:manipulation;user-select:none;-webkit-touch-callout:none}
.sp-chalk-line-button-face{display:grid;place-items:center;height:56px;border-radius:12px;background:var(--sp-ink);transition:scale var(--sp-press),translate var(--sp-press)}
.sp-chalk-line-button[data-held] .sp-chalk-line-button-face{scale:.98;translate:0 -3px}
.sp-chalk-line-button-bed{position:absolute;left:8px;right:8px;bottom:12px;height:2px}
.sp-chalk-line-button-bed::before,.sp-chalk-line-button-bed::after{content:'';position:absolute;top:-4px;width:10px;height:10px;border-radius:50%;background:var(--sp-ink);z-index:2}
.sp-chalk-line-button-bed::before{left:-5px}
.sp-chalk-line-button-bed::after{right:-5px}
.sp-chalk-line-button-string{position:absolute;top:0;width:50%;height:1.5px;background:var(--sp-ink);z-index:1;transition:rotate 70ms ease-in,scale 70ms ease-in}
.sp-chalk-line-button-string:first-child{left:0;transform-origin:0 50%}
.sp-chalk-line-button-string:nth-child(2){right:0;transform-origin:100% 50%}
.sp-chalk-line-button[data-held] .sp-chalk-line-button-string{transition:rotate 220ms var(--sp-out),scale 220ms var(--sp-out)}
.sp-chalk-line-button[data-held] .sp-chalk-line-button-string:first-child{rotate:-${TURN};scale:${LONGER} 1}
.sp-chalk-line-button[data-held] .sp-chalk-line-button-string:nth-child(2){rotate:${TURN};scale:${LONGER} 1}
.sp-chalk-line-button-strings{position:absolute;inset:0}
.sp-chalk-line-button:not([data-held]) .sp-chalk-line-button-strings[data-struck]{animation:sp-chalk-line-button-twang 420ms linear 60ms}
.sp-chalk-line-button-chalk{position:absolute;left:0;right:0;top:4px;width:100%;height:7px;overflow:visible;opacity:0}
.sp-chalk-line-button-chalk[data-struck]{opacity:1;animation:sp-chalk-line-button-strike 120ms 50ms both}
.sp-chalk-line-button-dust{position:absolute;left:var(--at);top:6px;width:var(--size);height:var(--size);border-radius:50%;background:var(--sp-tone);opacity:0;animation:sp-chalk-line-button-dust 900ms cubic-bezier(.1,.7,.3,1) 60ms}
@keyframes sp-chalk-line-button-twang{0%{translate:0 5px}18%{translate:0 -4px}38%{translate:0 3px}58%{translate:0 -2px}78%{translate:0 1px}}
@keyframes sp-chalk-line-button-strike{from{opacity:0;scale:1 2.6}}
@keyframes sp-chalk-line-button-dust{0%{opacity:1}55%{opacity:.6}100%{opacity:0;translate:var(--x) var(--y)}}
@media (prefers-reduced-motion:reduce){.sp-chalk-line-button-face,.sp-chalk-line-button-string{transition:none!important;scale:none!important;rotate:none!important}.sp-chalk-line-button .sp-chalk-line-button-strings{animation:none}.sp-chalk-line-button-chalk[data-struck]{animation:none}.sp-chalk-line-button-dust{animation:none}}
@media (forced-colors:active){.sp-chalk-line-button{border-color:ButtonText}.sp-chalk-line-button-string{background:CanvasText}}
`;

export interface ChalkLineButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What the button does. */
  children: ReactNode;
}

/**
 * A button over a builder’s chalk line. Holding it pulls the string up in the
 * middle, and letting go snaps it down and leaves a line of chalk.
 */
export function ChalkLineButton({ children, onClick, className, type = 'button', ...props }: ChalkLineButtonProps) {
  const [held, setHeld] = useState(false);
  const [strikes, setStrikes] = useState(0);
  const pulled = useRef(false);
  const hold = useHold({
    onStart: () => {
      pulled.current = true;
      setHeld(true);
    },
    onEnd: () => {
      setHeld(false);
      setStrikes((count) => count + 1);
    },
  });
  const struck = strikes > 0 || undefined;

  return (
    <>
      <Style name="chalk-line-button">{css}</Style>
      <button {...props} {...hold} type={type} className={classes('sp sp-chalk-line-button', className)} data-held={held || undefined}
        onClick={(event) => {
          onClick?.(event);
          // A screen reader clicks without holding anything down. It gets its chalk too.
          if (!pulled.current) setStrikes((count) => count + 1);
          pulled.current = false;
        }}
      >
        <span className="sp-chalk-line-button-face">{children}</span>
        <span className="sp-chalk-line-button-bed" aria-hidden="true">
          {/* The chalk: a solid core, broken up by the grain of the floor. */}
          <svg key={`chalk ${strikes}`} className="sp-chalk-line-button-chalk" viewBox="0 0 256 7" preserveAspectRatio="none" data-struck={struck}>
            <path d="M0 3.500H256" stroke="var(--sp-tone)" strokeWidth="4" />
            <path d="M0 1.500H256" stroke="var(--sp-tone)" strokeWidth="1.500" strokeDasharray="7 3 2 5 13 2 3 4" />
            <path d="M0 6H256" stroke="var(--sp-tone)" strokeWidth="1.500" strokeDasharray="2 6 9 3 4 7 1 3" />
          </svg>
          <span key={`string ${strikes}`} className="sp-chalk-line-button-strings" data-struck={struck}>
            <span className="sp-chalk-line-button-string" />
            <span className="sp-chalk-line-button-string" />
          </span>
          {struck &&
            DUST.map((speck, index) => (
              <span key={`${strikes} ${index}`} className="sp-chalk-line-button-dust" style={vars({ '--at': `${(speck.at * 100).toFixed(1)}%`, '--x': `${speck.x.toFixed(1)}px`, '--y': `${speck.y.toFixed(1)}px`, '--size': `${speck.size.toFixed(1)}px` })} />
            ))}
        </span>
      </button>
    </>
  );
}
