'use client';

import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const css = `
.sp-escapement-button{position:relative;display:inline-flex;align-items:center;gap:14px;min-width:272px;min-height:96px;padding-inline:14px 24px;border:1.5px solid var(--sp-edge);border-radius:16px;background:var(--sp-card);color:var(--sp-ink);font-size:17px;font-weight:650;transition:scale var(--sp-press),border-color 200ms}
.sp-escapement-button:active:not([aria-disabled=true]){scale:.97}
.sp-escapement-button[aria-disabled=true]{cursor:default;border-color:var(--sp-line)}
.sp-escapement-button svg{flex:none;width:68px;height:78px;overflow:visible}
.sp-escapement-button-wheel{transform-origin:34px 46px;rotate:var(--turn);transition:rotate 260ms linear(0,-.12 12%,.55 30%,1.16 52%,.94 70%,1.02 85%,1) 70ms}
.sp-escapement-button-tooth{fill:var(--sp-tone);transition:fill 200ms 150ms}
.sp-escapement-button-tooth[data-passed]{fill:var(--sp-edge)}
.sp-escapement-button-rim{fill:none;stroke:var(--sp-ink);stroke-width:3}
.sp-escapement-button-pallet{transform-origin:34px 5px;rotate:var(--rock);transition:rotate 110ms cubic-bezier(.6,0,.9,.5)}
.sp-escapement-button-anchor{fill:var(--sp-ink);stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-escapement-button-pin{fill:var(--sp-ink)}
.sp-escapement-button-words{display:grid;text-align:start}
.sp-escapement-button-words>span{grid-area:1/1;align-self:center;transition:opacity 160ms,translate var(--sp-press)}
.sp-escapement-button-wait{display:grid;opacity:0;translate:0 8px;line-height:1.25}
.sp-escapement-button-wait small{color:var(--sp-quiet);font-size:14px;font-weight:500;font-variant-numeric:tabular-nums}
.sp-escapement-button[aria-disabled=true] .sp-escapement-button-label{opacity:0;translate:0 -8px;transition:opacity 70ms,translate var(--sp-press)}
.sp-escapement-button[aria-disabled=true] .sp-escapement-button-wait{opacity:1;translate:0 0;transition:opacity 140ms 80ms,translate var(--sp-press) 80ms}
@media (prefers-reduced-motion:reduce){.sp-escapement-button,.sp-escapement-button-wheel,.sp-escapement-button-pallet,.sp-escapement-button-words>span{transition:none}.sp-escapement-button-pallet{rotate:0deg}}
@media (forced-colors:active){.sp-escapement-button-tooth{fill:CanvasText}.sp-escapement-button-tooth[data-passed]{fill:GrayText}.sp-escapement-button-rim,.sp-escapement-button-anchor{stroke:CanvasText}.sp-escapement-button-pin,.sp-escapement-button-anchor{fill:CanvasText}}
`;

/** One ratchet tooth on the rim of the wheel: a steep face, then a long back that leans the way it turns. */
function tooth(index: number, count: number): string {
  const spot = (turn: number, radius: number): string => {
    const angle = ((turn / count) * 2 - 0.5) * Math.PI;
    return `${(34 + Math.cos(angle) * radius).toFixed(2)} ${(46 + Math.sin(angle) * radius).toFixed(2)}`;
  };
  return `M${spot(index - 0.52, 20)}L${spot(index - 0.15, 25)}L${spot(index + 0.42, 31)}L${spot(index + 0.46, 20)}Z`;
}

export interface EscapementButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What it does when it is ready, such as “Resend code”. */
  children: ReactNode;
  /** How long to wait after a press. The wheel has one tooth for each second. */
  seconds?: number;
  /** Shown while it waits. */
  sent?: string;
  /** Shown under it, with {seconds} for what is left. */
  countdown?: string;
  /** Called when a press is accepted. */
  onSend?: () => void;
}

/**
 * A resend button with a clock escapement. After a press the pallet rocks and
 * lets the wheel go on by one tooth a second, and when the last tooth has passed
 * the button is ready again.
 */
export function EscapementButton({ children, seconds = 12, sent = 'Code sent', countdown = 'Again in {seconds} s', onSend, onClick, className, type = 'button', ...props }: EscapementButtonProps) {
  const teeth = Math.max(6, Math.min(30, Math.round(seconds)));
  const [tick, setTick] = useState<number | null>(null);
  const [runs, setRuns] = useState(0);
  const waiting = tick !== null;
  const passed = tick ?? 0;
  const turned = runs * teeth + passed;

  useEffect(() => {
    if (tick === null) return;
    const next = setTimeout(() => {
      if (tick + 1 < teeth) setTick(tick + 1);
      else {
        setTick(null);
        setRuns((value) => value + 1);
      }
    }, 1000);
    return () => clearTimeout(next);
  }, [tick, teeth]);

  return (
    <>
      <Style name="escapement-button">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-escapement-button', className)}
        aria-disabled={waiting}
        onClick={(event) => {
          if (waiting) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
          onSend?.();
          setTick(0);
        }}
      >
        <svg viewBox="0 0 68 78" aria-hidden="true" style={vars({ '--turn': `${(-turned * 360) / teeth}deg`, '--rock': waiting ? `${passed % 2 ? -13 : 13}deg` : '0deg' })}>
          <g className="sp-escapement-button-wheel">
            {Array.from({ length: teeth }, (_, index) => (
              <path key={index} className="sp-escapement-button-tooth" d={tooth(index, teeth)} data-passed={index < passed || undefined} />
            ))}
            <circle className="sp-escapement-button-rim" cx="34" cy="46" r="19.5" />
            <path className="sp-escapement-button-rim" d="M34 26v40M14 46h40" />
          </g>
          <circle className="sp-escapement-button-pin" cx="34" cy="46" r="5" />
          <g className="sp-escapement-button-pallet">
            {/* Two solid arms with a claw each: one bites between two teeth while the other lets go. */}
            <path className="sp-escapement-button-anchor" d="M34 2 17 9 7 24l8 7-1-9 6-8 14-5 14 5 6 8-1 9 8-7-10-15Z" />
          </g>
          <circle className="sp-escapement-button-rim" cx="34" cy="6" r="3" style={{ fill: 'var(--sp-card)' }} />
        </svg>
        <span className="sp-escapement-button-words">
          <span className="sp-escapement-button-label" aria-hidden={waiting}>
            {children}
          </span>
          <span className="sp-escapement-button-wait" aria-hidden={!waiting}>
            {sent}
            <small>{countdown.replace('{seconds}', String(teeth - passed))}</small>
          </span>
        </span>
      </button>
      <span role="status" className="sp-sr">
        {waiting ? sent : ''}
      </span>
    </>
  );
}
