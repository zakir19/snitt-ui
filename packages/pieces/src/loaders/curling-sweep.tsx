'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-curling-sweep{display:grid;gap:10px;width:min(100%,420px);container-type:inline-size}
.sp-curling-sweep-ice{position:relative;height:132px;border-radius:14px;overflow:clip;background:light-dark(#e6f1f8,#1d2b3a);border:1.5px solid light-dark(#b9d0e0,#33495f)}
.sp-curling-sweep-ice svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.sp-curling-sweep-house{position:absolute;top:50%;inset-inline-end:6px;width:116px;height:116px;margin-top:-58px;border-radius:50%;background:radial-gradient(closest-side,var(--sp-card) 0 26%,var(--sp-bad) 27% 34%,var(--sp-card) 35% 66%,var(--sp-tone) 67% 99%,transparent 100%)}
.sp-curling-sweep-lane{position:absolute;inset-block:0;inset-inline-start:34px;inset-inline-end:64px}
.sp-curling-sweep-run{position:absolute;inset-block:0;inset-inline-start:0;width:100%;translate:calc(var(--at)*100%) 0;transition:translate 420ms linear}
[dir=rtl] .sp-curling-sweep-run{translate:calc(var(--at)*-100%) 0}
.sp-curling-sweep-trail{position:absolute;top:calc(50% - 8px);inset-inline-start:0;width:calc(var(--at)*100%);height:16px;border-block:1.5px solid light-dark(#9dbdd4,#48647f);transition:width 420ms linear}
.sp-curling-sweep-stone{position:absolute;top:50%;inset-inline-start:0;width:52px;height:52px;margin:-26px 0 0;margin-inline-start:-26px;rotate:calc(var(--at)*300deg);transition:rotate 420ms linear,scale var(--sp-loose)}
.sp-curling-sweep-broom{position:absolute;top:50%;inset-inline-start:29px;width:28px;height:17px;margin-top:-8.5px;transition:opacity 250ms,translate var(--sp-move)}
.sp-curling-sweep-broom:nth-of-type(2){inset-inline-start:61px}
.sp-curling-sweep-brush{position:absolute;inset:0;animation:sp-curling-sweep-scrub 520ms ease-in-out infinite alternate}
.sp-curling-sweep-broom:nth-of-type(2) .sp-curling-sweep-brush{animation-delay:-260ms}
.sp-curling-sweep[data-hard] .sp-curling-sweep-brush{animation-duration:130ms}
.sp-curling-sweep[data-hard] .sp-curling-sweep-broom:nth-of-type(2) .sp-curling-sweep-brush{animation-delay:-65ms}
.sp-curling-sweep-pad{position:absolute;inset:0;border-radius:5px;background:repeating-linear-gradient(90deg,#6b3f12 0 1.5px,transparent 1.5px 4px) 2px 100%/calc(100% - 4px) 4px no-repeat,#f2a33a;border:1.5px solid #6b3f12}
.sp-curling-sweep-pad::before,.sp-curling-sweep-pad::after{content:'';position:absolute;top:3px;inset-inline-start:9px}
.sp-curling-sweep-pad::before{width:92px;height:5px;border-radius:3px;background:linear-gradient(90deg,var(--sp-ink) 0 56%,var(--sp-bad) 56% 82%,var(--sp-ink) 82%);transform-origin:0 50%;rotate:-72deg}
.sp-curling-sweep-pad::after{width:9px;height:9px;margin:-3px 0 0 -1px;border-radius:50%;background:var(--sp-ink)}
.sp-curling-sweep-broom:nth-of-type(2) .sp-curling-sweep-pad::before{rotate:72deg}
[dir=rtl] .sp-curling-sweep-pad::before{transform-origin:100% 50%;rotate:72deg;background:linear-gradient(270deg,var(--sp-ink) 0 56%,var(--sp-bad) 56% 82%,var(--sp-ink) 82%)}
[dir=rtl] .sp-curling-sweep-broom:nth-of-type(2) .sp-curling-sweep-pad::before{rotate:-72deg}
.sp-curling-sweep-frost{position:absolute;top:-8px;inset-inline-start:26px;width:4px;height:4px;border-radius:50%;background:light-dark(#7fa9c6,#cfe4f5);box-shadow:5px 9px 0 -1px light-dark(#7fa9c6,#cfe4f5),-6px 20px 0 light-dark(#7fa9c6,#cfe4f5),5px 17px 0 -1px light-dark(#7fa9c6,#cfe4f5);opacity:0}
.sp-curling-sweep[data-hard] .sp-curling-sweep-frost{animation:sp-curling-sweep-frost 260ms linear infinite}
.sp-curling-sweep[data-done] .sp-curling-sweep-broom{opacity:0;translate:26px -34px}
.sp-curling-sweep[data-done] .sp-curling-sweep-broom:nth-of-type(2){translate:26px 34px}
[dir=rtl] .sp-curling-sweep[data-done] .sp-curling-sweep-broom{translate:-26px -34px}
[dir=rtl] .sp-curling-sweep[data-done] .sp-curling-sweep-broom:nth-of-type(2){translate:-26px 34px}
.sp-curling-sweep[data-done] .sp-curling-sweep-stone{scale:1.12}
.sp-curling-sweep-words{display:flex;justify-content:space-between;gap:12px;font-weight:600}
.sp-curling-sweep-words span:last-child{font-variant-numeric:tabular-nums}
@keyframes sp-curling-sweep-scrub{from{translate:-2px -15px}to{translate:2px 15px}}
@keyframes sp-curling-sweep-frost{from{opacity:1;translate:0 0}to{opacity:0;translate:14px -4px}}
@media (prefers-reduced-motion:reduce){.sp-curling-sweep :is(.sp-curling-sweep-brush,.sp-curling-sweep-frost){animation:none!important}.sp-curling-sweep :is(.sp-curling-sweep-run,.sp-curling-sweep-trail,.sp-curling-sweep-stone,.sp-curling-sweep-broom){transition:none}}
@media (forced-colors:active){.sp-curling-sweep-stone circle{fill:CanvasText}.sp-curling-sweep-trail{border-color:CanvasText}}
`;

export interface CurlingSweepProps extends ComponentProps<'div'> {
  /** How far along the work is, from 0 to 100. */
  value: number;
  /** What is being done. */
  label?: string;
  /** Said instead of the label when the stone has arrived. */
  doneLabel?: string;
}

/**
 * Progress as a curling stone on its way to the rings. When the progress slows,
 * the two brooms in front of it scrub hard.
 */
export function CurlingSweep({ value, label = 'Sending', doneLabel = 'Sent', className, ...props }: CurlingSweepProps) {
  const at = Math.min(1, Math.max(0, value / 100));
  const done = at >= 1;
  const [hard, setHard] = useState(false);
  const seen = useRef({ value, when: 0 });

  useEffect(() => {
    const now = performance.now();
    const { value: before, when } = seen.current;
    seen.current = { value, when: now };
    // Percent per second since the last report. Slow means the sweepers have work to do.
    if (when) setHard((value - before) / Math.max(0.05, (now - when) / 1000) < 14);
    // No report for a while is as slow as it gets.
    const quiet = setTimeout(() => setHard(true), 900);
    return () => clearTimeout(quiet);
  }, [value]);

  return (
    <>
      <Style name="curling-sweep">{css}</Style>
      <div {...props} className={classes('sp sp-curling-sweep', className)} data-done={done || undefined} data-hard={(hard && !done) || undefined} style={{ ...vars({ '--at': at }), ...props.style }}>
        <div className="sp-curling-sweep-ice" role="progressbar" aria-label={label} aria-valuenow={Math.round(at * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span className="sp-curling-sweep-house" />
          <span className="sp-curling-sweep-lane">
            <span className="sp-curling-sweep-trail" />
            <span className="sp-curling-sweep-run">
              {[0, 1].map((broom) => (
                <span key={broom} className="sp-curling-sweep-broom">
                  <span className="sp-curling-sweep-brush">
                    <span className="sp-curling-sweep-pad" />
                    <span className="sp-curling-sweep-frost" />
                  </span>
                </span>
              ))}
              <span className="sp-curling-sweep-stone">
                <svg viewBox="-26 -26 52 52" aria-hidden="true">
                  <circle r="25" fill="#8b949e" stroke="#3a414a" strokeWidth="2" />
                  <circle r="17" fill="#a9b2bb" />
                  <circle r="11" fill="var(--sp-bad)" />
                  <rect x="-4.500" y="-4.500" width="24" height="9" rx="4.500" fill="#f4f1ea" stroke="#3a414a" strokeWidth="1.500" />
                </svg>
              </span>
            </span>
          </span>
        </div>
        <span className="sp-curling-sweep-words">
          <span role="status">{done ? doneLabel : label}</span>
          <span aria-hidden="true">{Math.round(at * 100)}%</span>
        </span>
      </div>
    </>
  );
}
