'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-barn-door{--s:1;width:min(100%,292px);padding:16px 0 14px;border-radius:16px;background:var(--sp-card);overflow:clip;font-size:14px}
[dir=rtl] .sp-barn-door{--s:-1}
.sp-barn-door-head{padding:0 18px 8px}
.sp-barn-door-bay{position:relative;margin-top:6px;padding-top:26px}
.sp-barn-door-rail{position:absolute;top:8px;inset-inline:6px;height:6px;border-radius:3px;background:var(--sp-ink)}
.sp-barn-door-inside{height:168px;padding:8px 18px 0;padding-inline-end:56px;display:grid;align-content:start}
.sp-barn-door-inside label,.sp-barn-door-head label{display:flex;align-items:center;gap:10px;min-height:46px}
.sp-barn-door input{width:18px;height:18px;flex:none;accent-color:var(--sp-tone)}
.sp-barn-door-inside label+label{border-top:1px solid var(--sp-line)}
.sp-barn-door-slide{position:absolute;z-index:1;top:20px;bottom:0;inset-inline:10px;transition:translate 720ms cubic-bezier(.55,.05,.3,1)}
.sp-barn-door[data-open] .sp-barn-door-slide{translate:calc(var(--s)*(100% - 40px)) 0}
.sp-barn-door-swing{position:absolute;inset:0;transform-origin:50% -9px}
.sp-barn-door-door{position:absolute;inset:8px 0 0;border-radius:8px;background:repeating-linear-gradient(90deg,transparent 0 44px,var(--sp-edge) 44px 45.500px),var(--sp-soft);border:2px solid var(--sp-edge)}
.sp-barn-door-door::before,.sp-barn-door-door::after{content:'';position:absolute;inset-inline:0;height:14px;background:var(--sp-line);border-block:2px solid var(--sp-edge)}
.sp-barn-door-door::before{top:16px}
.sp-barn-door-door::after{bottom:16px}
.sp-barn-door-brace{position:absolute;inset:38px 0 30px;width:100%;height:calc(100% - 68px);fill:none}
.sp-barn-door-brace path{vector-effect:non-scaling-stroke}
[dir=rtl] .sp-barn-door-brace{scale:-1 1}
.sp-barn-door-label{position:absolute;z-index:1;top:50%;inset-inline:52px 20px;translate:0 -50%;padding:8px 12px;border-radius:8px;background:var(--sp-card);border:2px solid var(--sp-edge);text-align:center;font-weight:650}
.sp-barn-door-hanger{position:absolute;top:-18px;width:20px;height:36px}
.sp-barn-door-hanger::before{content:'';position:absolute;top:8px;inset-inline-start:7px;width:6px;height:28px;border-radius:3px;background:var(--sp-ink)}
.sp-barn-door-wheel{position:absolute;top:0;inset-inline-start:0;width:20px;height:20px;border-radius:50%;border:4px solid var(--sp-ink);background:conic-gradient(var(--sp-ink) 0 12%,var(--sp-card) 0 25%,var(--sp-ink) 0 37%,var(--sp-card) 0 50%,var(--sp-ink) 0 62%,var(--sp-card) 0 75%,var(--sp-ink) 0 87%,var(--sp-card) 0);transition:rotate 720ms cubic-bezier(.55,.05,.3,1)}
.sp-barn-door[data-open] .sp-barn-door-wheel{rotate:calc(var(--s)*1440deg)}
.sp-barn-door .sp-barn-door-handle{position:absolute;z-index:2;top:50%;inset-inline-start:6px;translate:0 -50%;width:30px;height:76px;display:grid;place-items:center;border-radius:8px;background:var(--sp-ink);color:var(--sp-paper);transition:scale var(--sp-press)}
.sp-barn-door .sp-barn-door-handle:active{scale:.94}
.sp-barn-door[data-used] .sp-barn-door-swing{animation:sp-barn-door-shut 2100ms both}
.sp-barn-door[data-used][data-open] .sp-barn-door-swing{animation-name:sp-barn-door-open}
@keyframes sp-barn-door-open{0%{rotate:0deg}12%{rotate:calc(var(--s)*4.5deg)}30%{rotate:calc(var(--s)*1deg)}42%{rotate:calc(var(--s)*-4.2deg)}55%{rotate:calc(var(--s)*2.8deg)}68%{rotate:calc(var(--s)*-1.7deg)}80%{rotate:calc(var(--s)*0.9deg)}91%{rotate:calc(var(--s)*-0.35deg)}100%{rotate:0deg}}
@keyframes sp-barn-door-shut{0%{rotate:0deg}12%{rotate:calc(var(--s)*-4.5deg)}30%{rotate:calc(var(--s)*-1deg)}42%{rotate:calc(var(--s)*4.2deg)}55%{rotate:calc(var(--s)*-2.8deg)}68%{rotate:calc(var(--s)*1.7deg)}80%{rotate:calc(var(--s)*-0.9deg)}91%{rotate:calc(var(--s)*0.35deg)}100%{rotate:0deg}}
@media (prefers-reduced-motion:reduce){.sp-barn-door-slide,.sp-barn-door-wheel,.sp-barn-door .sp-barn-door-handle{transition:none}.sp-barn-door .sp-barn-door-swing{animation:none!important}}
@media (forced-colors:active){.sp-barn-door-door{background:Canvas;border-color:CanvasText}.sp-barn-door-handle{border:2px solid ButtonText}}
`;

export interface BarnDoorProps extends ComponentProps<'div'> {
  /** What is always in view above the rail: a heading and the everyday settings. */
  head: ReactNode;
  /** The advanced settings behind the door. */
  children: ReactNode;
  /** What is painted on the door, and the name of its handle. */
  label?: string;
  /** Called when the door is slid open or shut. */
  onOpenChange?: (open: boolean) => void;
}

/** Advanced settings behind a barn door. Slide it aside and it swings under its rollers until it hangs still. */
export function BarnDoor({ head, children, label = 'Advanced settings', onOpenChange, className, ...props }: BarnDoorProps) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const id = useId();
  return (
    <>
      <Style name="barn-door">{css}</Style>
      <div {...props} className={classes('sp sp-barn-door', className)} data-open={open || undefined} data-used={used || undefined}>
        <div className="sp-barn-door-head">{head}</div>
        <div className="sp-barn-door-bay">
          <div className="sp-barn-door-rail" aria-hidden="true" />
          <div className="sp-barn-door-slide">
            <div className="sp-barn-door-swing">
              <div className="sp-barn-door-door" aria-hidden="true" />
              {/* The brace is what makes boards a barn door. Drawn twice: its edge, then its face. */}
              <svg className="sp-barn-door-brace" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 100 100 0" stroke="var(--sp-edge)" strokeWidth="20" />
                <path d="M0 100 100 0" stroke="var(--sp-line)" strokeWidth="16" />
              </svg>
              <span className="sp-barn-door-label" aria-hidden="true">
                {label}
              </span>
              {[6, 74].map((at) => (
                <span key={at} className="sp-barn-door-hanger" style={{ insetInlineStart: `${at}%` }} aria-hidden="true">
                  <span className="sp-barn-door-wheel" />
                </span>
              ))}
              <button
                type="button"
                className="sp-barn-door-handle"
                aria-label={label}
                aria-expanded={open}
                aria-controls={id}
                onClick={() => {
                  setUsed(true);
                  setOpen(!open);
                  onOpenChange?.(!open);
                }}
              >
                <svg width="10" height="34" viewBox="0 0 10 34" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" aria-hidden="true">
                  <path d="M2 2v30M8 2v30" />
                </svg>
              </button>
            </div>
          </div>
          <div className="sp-barn-door-inside" id={id} inert={!open}>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
