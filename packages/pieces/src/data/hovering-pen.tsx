'use client';

import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a signature is written left to right
const css = `
.sp-hovering-pen{display:grid;gap:10px;width:min(100%,320px);padding:18px;border-radius:14px;background:var(--sp-card);color:var(--sp-ink)}
.sp-hovering-pen-ask{font-size:14px;line-height:1.5}
.sp-hovering-pen-ask strong{display:block;font-size:16px}
.sp-hovering-pen-ask span{color:var(--sp-quiet)}
.sp-hovering-pen svg{width:100%;height:auto;overflow:visible;direction:ltr}
.sp-hovering-pen-rule{stroke:var(--sp-edge);stroke-width:1.5}
.sp-hovering-pen-cross{stroke:var(--sp-quiet);stroke-width:2;stroke-linecap:round;fill:none}
.sp-hovering-pen-ink{fill:none;stroke:var(--sp-tone-ink);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:1}
.sp-hovering-pen[data-state=signed] .sp-hovering-pen-ink{stroke-dashoffset:0}
.sp-hovering-pen-held{translate:44px 58px}
.sp-hovering-pen[data-state=signed] .sp-hovering-pen-held{translate:222px 44px}
.sp-hovering-pen[data-state=signed] .sp-hovering-pen-lean{rotate:-60deg;transition-delay:1500ms}
.sp-hovering-pen[data-state=refused] .sp-hovering-pen-held{translate:92px 82px}
.sp-hovering-pen-lean{rotate:-52deg;transition:rotate var(--sp-settle)}
.sp-hovering-pen[data-state=refused] .sp-hovering-pen-lean{rotate:-3deg;transition:rotate var(--sp-loose) 380ms}
.sp-hovering-pen[data-state=waiting] .sp-hovering-pen-nerve{animation:sp-hovering-pen-tremble 2.4s ease-in-out infinite}
.sp-hovering-pen-barrel{fill:var(--sp-ink)}
.sp-hovering-pen-metal{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-hovering-pen-band{fill:var(--sp-2)}
.sp-hovering-pen-cap{opacity:0;translate:-44px 0;transition:translate 140ms,opacity 120ms}
.sp-hovering-pen[data-state=refused] .sp-hovering-pen-cap{opacity:1;translate:0 0;transition:translate 340ms linear(0,.02,.1,.3,.62,1.03,1,.97,1),opacity 90ms}
.sp-hovering-pen-shadow{fill:var(--sp-ink);opacity:.16;translate:54px 85px;transition:opacity 200ms}
.sp-hovering-pen:not([data-state=waiting]) .sp-hovering-pen-shadow{opacity:0}
.sp-hovering-pen-who{fill:var(--sp-quiet);font-size:12px}
.sp-hovering-pen-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-height:40px}
.sp-hovering-pen-row span{font-size:14px;font-weight:600;margin-inline-end:auto}
.sp-hovering-pen button{min-height:40px;padding:0 18px;border-radius:10px;font-weight:600;font-size:14px;background:var(--sp-soft);transition:scale var(--sp-press)}
.sp-hovering-pen button:first-of-type{background:var(--sp-tone);color:var(--sp-on-tone)}
.sp-hovering-pen button:active{scale:.96}
@keyframes sp-hovering-pen-tremble{0%,100%{translate:0 0;rotate:0deg}8%{translate:.6px -.4px}16%{translate:-.5px .5px;rotate:.5deg}24%{translate:.4px 0}32%{translate:-.6px -.3px;rotate:-.4deg}40%{translate:0 .5px}50%{translate:0 -3px}62%{translate:.5px -2.400px;rotate:.4deg}74%{translate:-.5px -1px}86%{translate:.4px .4px;rotate:-.3deg}}
@media (prefers-reduced-motion:reduce){.sp-hovering-pen[data-state=waiting] .sp-hovering-pen-nerve{animation:none}.sp-hovering-pen .sp-hovering-pen-lean,.sp-hovering-pen .sp-hovering-pen-cap,.sp-hovering-pen button{transition:none}}
@media (forced-colors:active){.sp-hovering-pen-barrel,.sp-hovering-pen-band{fill:CanvasText}.sp-hovering-pen-ink{stroke:CanvasText}}
`;

export interface HoveringPenProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** What the agent wants to do, in a few words. */
  action: ReactNode;
  /** What that will mean. */
  detail?: ReactNode;
  /** Who signs, printed under the line. The drawn hand in `SIGNATURE` reads “Maja L”: redraw it with the name. */
  signer?: string;
  /** Called with the answer. */
  onDecide?: (approved: boolean) => void;
}

const SIGNATURE =
  'M44 80C50 60 57 42 61 45S58 66 61 70C67 58 76 43 80 47S76 72 81 77C88 79 97 60 104 61C96 56 87 76 95 77C101 77 105 66 107 61C103 74 105 80 112 77C118 73 123 64 125 61C126 76 119 101 110 99C104 93 122 83 135 76C141 65 150 58 156 61C147 56 138 77 146 77C152 77 156 65 158 61C154 74 156 80 163 77C171 73 174 50 180 40C184 32 188 36 183 50C178 66 170 80 177 81C187 82 196 72 222 70';

/** An agent waits for your word with its pen just above the line, trembling. Approve and it comes down and signs, refuse and the cap goes on. */
export function HoveringPen({ action, detail, signer = 'Maja Lindqvist', onDecide, className, ...props }: HoveringPenProps) {
  const [state, setState] = useState<'waiting' | 'signed' | 'refused'>('waiting');
  const pen = useRef<SVGGElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const id = useId().replace(/[^\w-]/g, '');

  const approve = (): void => {
    const path = ink.current;
    if (!path) return;
    setState('signed');
    onDecide?.(true);
    const length = path.getTotalLength();
    const timing = { duration: 1300, easing: 'cubic-bezier(.35,.15,.65,.85)' };
    const points = Array.from({ length: 81 }, (_, index) => {
      const { x, y } = path.getPointAtLength((index / 80) * length);
      return `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    // Down to the paper, along the name, then up and away.
    animate(pen.current, { translate: ['44px 58px', points[0] ?? ''] }, { duration: 200, easing: 'cubic-bezier(.6,0,.9,.6)', fill: 'backwards' });
    animate(pen.current, { translate: points }, { ...timing, delay: 200, fill: 'backwards' });
    animate(pen.current, { translate: [points[80] ?? '', '214px 36px', '222px 44px'] }, { duration: 420, delay: 1500, easing: 'ease-in-out' });
    animate(path, { strokeDashoffset: [1, 0] }, { ...timing, delay: 200, fill: 'backwards' });
  };
  const refuse = (): void => {
    setState('refused');
    onDecide?.(false);
    animate(pen.current, { translate: ['44px 58px', '100px 56px', '92px 82px'], offset: [0, 0.6, 1] }, { duration: 640, easing: 'ease-in-out' });
  };

  return (
    <>
      <Style name="hovering-pen">{css}</Style>
      <div {...props} className={classes('sp sp-hovering-pen', className)} data-state={state}>
        <p className="sp-hovering-pen-ask">
          <strong>{action}</strong>
          <span>{detail}</span>
        </p>
        <svg viewBox="0 -28 284 144" aria-hidden="true">
          <path className="sp-hovering-pen-rule" d="M10 86H274" />
          <path className="sp-hovering-pen-cross" d="M14 70l10 10M24 70l-10 10" />
          <text className="sp-hovering-pen-who" x="10" y="106">
            {signer}
          </text>
          <path ref={ink} id={`${id}-ink`} className="sp-hovering-pen-ink" pathLength="1" d={SIGNATURE} />
          <ellipse className="sp-hovering-pen-shadow" rx="13" ry="2.5" />
          <g ref={pen} className="sp-hovering-pen-held">
            <g className="sp-hovering-pen-nerve">
              <g className="sp-hovering-pen-lean">
                {/* The nib is at 0 0 and the pen runs to the right from there. */}
                <path className="sp-hovering-pen-metal" d="M0 0L17-6V6ZM2 0H11" />
                <path className="sp-hovering-pen-barrel" d="M17-6.500L27-8H104q8 0 8 8t-8 8H27L17 6.500Z" />
                <path className="sp-hovering-pen-band" d="M72-8h7V8h-7z" />
                <path className="sp-hovering-pen-metal" d="M84-8V-11.500H104V-8" />
                <g className="sp-hovering-pen-cap">
                  <path className="sp-hovering-pen-barrel" stroke="var(--sp-card)" strokeWidth="1.500" d="M-6-6q0-4 6-4H31V10H0q-6 0-6-4Z" />
                  <path className="sp-hovering-pen-band" d="M24-10h4V10h-4z" />
                </g>
              </g>
            </g>
          </g>
        </svg>
        <div className="sp-hovering-pen-row">
          <span role="status">{state === 'signed' ? 'Signed and sent.' : state === 'refused' ? 'Refused. Nothing sent.' : ''}</span>
          {state === 'waiting' ? (
            <>
              <button type="button" onClick={approve}>
                Approve
              </button>
              <button type="button" onClick={refuse}>
                Refuse
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setState('waiting')}>
              Ask again
            </button>
          )}
        </div>
      </div>
    </>
  );
}
