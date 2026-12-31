'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** One figure of eight round the two buttons, at 140 78 and 140 120, a little off each time. */
const eight = (nudge: number): string => {
  const x = 140 + nudge;
  return `C${x + 22} 88 ${x + 20} 58 ${x} 58C${x - 20} 58 ${x - 22} 88 ${x} 99C${x + 22} 110 ${x + 20} 140 ${x} 140C${x - 20} 140 ${x - 22} 110 ${x} 99`;
};
const WOUND = `M140 99${eight(-2)}${eight(2.5)}${eight(0)}`;
/** The free end once it hangs: from the lower button down across the pocket. */
const TAIL = 'M140 120C166 122 208 130 210 154S188 176 202 198';

const css = `
.sp-string-tie{display:grid;justify-items:center;gap:6px;width:min(100%,292px)}
.sp-string-tie-envelope{position:relative;width:280px;max-width:100%;height:270px;perspective:900px}
.sp-string-tie-back,.sp-string-tie-front{position:absolute;inset-inline:0;bottom:0;height:160px;border-radius:6px 6px 14px 14px}
.sp-string-tie-back{background:var(--sp-soft);border:1.500px solid var(--sp-edge)}
.sp-string-tie-front{z-index:2;background:var(--sp-card);border:1.500px solid var(--sp-edge);border-radius:2px 2px 14px 14px;padding:0 16px 16px;display:flex;flex-direction:column;justify-content:end;font-size:13px;color:var(--sp-quiet)}
.sp-string-tie-front strong{font-size:16px;color:var(--sp-ink)}
.sp-string-tie-sheet{position:absolute;z-index:1;inset-inline:48px;bottom:8px;height:150px;padding:14px 16px;border-radius:6px;background:var(--sp-card);border:1px solid var(--sp-line);box-shadow:0 -2px 10px rgb(0 0 0/.1);font-size:13px;line-height:1.5;translate:0 0;transition:translate 300ms var(--sp-both)}
.sp-string-tie-flap{position:absolute;z-index:3;inset-inline:0;bottom:158px;height:0;transform-style:preserve-3d;transform:rotateX(0deg);transition:transform 420ms var(--sp-both) 0ms,z-index 0ms 210ms}
.sp-string-tie-flap svg{position:absolute;top:0;inset-inline-start:0;width:100%;height:104px;overflow:visible;fill:var(--sp-soft);stroke:var(--sp-edge);stroke-width:1.500}
.sp-string-tie-wheel{position:absolute;z-index:4;width:30px;height:30px;inset-inline-start:calc(50% - 15px);border-radius:50%;background:var(--sp-card);border:2px solid var(--sp-ink);box-shadow:inset 0 0 0 5px var(--sp-soft)}
.sp-string-tie-wheel::after{content:'';position:absolute;inset:10px;border-radius:50%;background:var(--sp-ink)}
.sp-string-tie-string{position:absolute;z-index:5;bottom:0;inset-inline-start:calc(50% - 140px);width:280px;height:204px;overflow:visible;fill:none;stroke:var(--sp-tone);stroke-width:2.500;stroke-linecap:round;pointer-events:none;transition:opacity 0ms}
.sp-string-tie-wound{stroke-dasharray:1 1;stroke-dashoffset:0;transition:stroke-dashoffset 540ms linear 420ms}
.sp-string-tie-tail{stroke-dasharray:1 1;stroke-dashoffset:1;transform-origin:140px 120px;transition:stroke-dashoffset 300ms var(--sp-out) 460ms,opacity 0ms 760ms;opacity:0}
.sp-string-tie[data-open] .sp-string-tie-wound{stroke-dashoffset:1;transition:stroke-dashoffset 900ms linear(0,.3 26%,.33 36%,.63 60%,.66 69%,.97 92%,1) 0ms}
.sp-string-tie[data-open] .sp-string-tie-tail{stroke-dashoffset:0;opacity:1;transition:stroke-dashoffset 900ms var(--sp-both),opacity 0ms;animation:sp-string-tie-swing 1100ms 620ms var(--sp-out) both}
[dir=rtl] .sp-string-tie-string{scale:-1 1}
@keyframes sp-string-tie-swing{0%{rotate:0deg}25%{rotate:11deg}50%{rotate:-7deg}72%{rotate:4deg}88%{rotate:-1.500deg}to{rotate:0deg}}
.sp-string-tie[data-open] .sp-string-tie-flap{z-index:0;transform:rotateX(180deg);transition:transform var(--sp-settle) 850ms,z-index 0ms 1000ms}
.sp-string-tie[data-open] .sp-string-tie-sheet{translate:0 -80px;transition:translate var(--sp-loose) 1180ms}
.sp-string-tie button{min-height:42px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-string-tie button:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-string-tie *{transition:none!important;animation:none!important}}
@media (forced-colors:active){.sp-string-tie-string{stroke:Highlight}}
`;

export interface StringTieProps extends ComponentProps<'div'> {
  /** What is written on the front of the envelope. */
  children: ReactNode;
  /** The document inside. */
  sheet: ReactNode;
  /** Text of the button that opens it. */
  action?: string;
  /** Text of the button that closes it. */
  close?: string;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
}

/** An envelope tied with string round two buttons. Opening unwinds the figure of eight turn by turn, then lifts the flap. */
export function StringTie({ children, sheet, action = 'Open the envelope', close = 'Tie it shut', onOpenChange, className, ...props }: StringTieProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <Style name="string-tie">{css}</Style>
      <div {...props} className={classes('sp sp-string-tie', className)} data-open={open || undefined}>
        <div className="sp-string-tie-envelope">
          <div className="sp-string-tie-back" />
          <div className="sp-string-tie-sheet" id={id} inert={!open}>
            {sheet}
          </div>
          <div className="sp-string-tie-front">{children}</div>
          <div className="sp-string-tie-flap" aria-hidden="true">
            <svg viewBox="0 0 280 90" preserveAspectRatio="none">
              <path d="M1 0H279L182 74Q140 102 98 74Z" />
            </svg>
            {/* The upper button is fixed to the flap and goes with it. */}
            <span className="sp-string-tie-wheel" style={{ top: 19 }} />
          </div>
          <span className="sp-string-tie-wheel" aria-hidden="true" style={{ bottom: 69 }} />
          <svg className="sp-string-tie-string" viewBox="0 0 280 204" aria-hidden="true">
            <path className="sp-string-tie-wound" pathLength="1" d={WOUND} />
            <path className="sp-string-tie-tail" pathLength="1" d={TAIL} />
          </svg>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen(!open);
            onOpenChange?.(!open);
          }}
        >
          {open ? close : action}
        </button>
      </div>
    </>
  );
}
