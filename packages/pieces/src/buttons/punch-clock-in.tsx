'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const ROWS = 4;

export interface Punch {
  /** Whether this was coming or going. */
  kind: 'in' | 'out';
  /** The hour as printed, such as “08:02”. */
  time: string;
}

// lint-ok: physical - the card and the slot are centred
const css = `
.sp-punch-clock-in{display:block;width:216px}
.sp-punch-clock-in-bay{position:relative;z-index:1;height:164px;margin-bottom:-11px;overflow:hidden;pointer-events:none}
.sp-punch-clock-in-card{position:absolute;bottom:-6px;left:30px;width:156px;height:154px;padding:12px 14px 0;border-radius:8px 8px 0 0;background:var(--sp-card);border:1.5px solid var(--sp-edge);font-size:13px;line-height:22px;font-variant-numeric:tabular-nums}
.sp-punch-clock-in-name{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:700;border-bottom:2px solid var(--sp-ink);margin-bottom:4px;line-height:24px}
.sp-punch-clock-in-row{display:flex;justify-content:space-between;height:24px;line-height:24px;border-bottom:1px solid var(--sp-line);color:var(--sp-quiet)}
.sp-punch-clock-in-row b{color:var(--sp-tone-ink);font:700 16px/24px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.sp-punch-clock-in button{position:relative;display:block;width:100%;height:72px;padding-top:10px;border-radius:16px;background:var(--sp-ink);color:var(--sp-paper);border:1px solid transparent;font-size:18px;font-weight:700;transition:scale var(--sp-press)}
.sp-punch-clock-in button:active{scale:.97}
.sp-punch-clock-in-slot{position:absolute;top:7px;left:24px;right:24px;height:7px;border-radius:4px;background:color-mix(in oklab,var(--sp-paper) 30%,var(--sp-ink))}
.sp-punch-clock-in[data-run] .sp-punch-clock-in-card{animation:sp-punch-clock-in-card 1200ms both}
.sp-punch-clock-in[data-run] [data-fresh]{animation:sp-punch-clock-in-ink 260ms var(--sp-out) 560ms both}
@keyframes sp-punch-clock-in-card{0%{translate:0 0;animation-timing-function:cubic-bezier(.3,0,.5,1)}8%{translate:0 -9px;animation-timing-function:cubic-bezier(.6,0,.9,.6)}27%,29%{translate:0 148px}33%{translate:0 152px}38%,48%{translate:0 148px;animation-timing-function:cubic-bezier(.2,.8,.3,1)}78%{translate:0 -6px}90%{translate:0 2px}100%{translate:0 0}}
@keyframes sp-punch-clock-in-ink{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-punch-clock-in button{transition:none}.sp-punch-clock-in[data-run] .sp-punch-clock-in-card{animation:none}.sp-punch-clock-in[data-run] [data-fresh]{animation-delay:0s}}
@media (forced-colors:active){.sp-punch-clock-in button{border-color:ButtonText}}
`;

export interface PunchClockInProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Whose card it is. */
  name: string;
  /** What is already printed on the card. */
  defaultPunches?: readonly Punch[];
  /** What the button says when the next stamp is an arrival. */
  inLabel?: string;
  /** What it says when the next stamp is a departure. */
  outLabel?: string;
  /** Called with each new stamp. */
  onPunch?: (punch: Punch) => void;
}

/**
 * A time recorder. The card drops into the button, gets a thump, and comes back
 * up with the hour printed in the next free row.
 */
export function PunchClockIn({ name, defaultPunches = [], inLabel = 'Clock in', outLabel = 'Clock out', onPunch, className, ...props }: PunchClockInProps) {
  const [state, setState] = useState({ punches: defaultPunches.slice(-ROWS), run: 0 });
  const { punches, run } = state;
  const next = punches.at(-1)?.kind === 'in' ? 'out' : 'in';
  const last = punches.at(-1);
  const button = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Style name="punch-clock-in">{css}</Style>
      <div {...props} className={classes('sp sp-punch-clock-in', className)} data-run={run || undefined}>
        <div className="sp-punch-clock-in-bay">
          {/* A new key for every stamp, so the card goes down again. */}
          <div className="sp-punch-clock-in-card" key={run}>
            <span className="sp-punch-clock-in-name">{name}</span>
            {Array.from({ length: ROWS }, (_, i) => (
              <span key={i} className="sp-punch-clock-in-row">
                {punches[i] && (
                  <>
                    <span data-fresh={(run && i === punches.length - 1) || undefined}>{punches[i].kind === 'in' ? 'In' : 'Out'}</span>
                    <b data-fresh={(run && i === punches.length - 1) || undefined}>{punches[i].time}</b>
                  </>
                )}
              </span>
            ))}
          </div>
        </div>
        <button
          ref={button}
          type="button"
          onClick={() => {
            // lint-ok: chance - the hour is read on the click, never while rendering
            const now = new Date();
            const punch: Punch = { kind: next, time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` };
            // A full card goes to the office, and a fresh one starts.
            setState({ punches: [...(punches.length >= ROWS ? [] : punches), punch], run: run + 1 });
            // The thump lands when the card reaches the bottom.
            animate(button.current, { translate: ['0 0', '0 6px', '0 -2px', '0 0'], scale: ['1', '1.03 .94', '.995 1.01', '1'] }, { duration: 420, delay: 320 });
            onPunch?.(punch);
          }}
        >
          <span className="sp-punch-clock-in-slot" aria-hidden="true" />
          {next === 'in' ? inLabel : outLabel}
        </button>
        <span role="status" className="sp-sr">
          {run && last ? `Clocked ${last.kind} at ${last.time}` : ''}
        </span>
      </div>
    </>
  );
}
