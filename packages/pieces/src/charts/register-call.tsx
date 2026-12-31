'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a day runs left to right
const css = `
.sp-register-call{display:grid;gap:10px;width:100%;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-register-call-day{position:relative;direction:ltr;margin-inline:8px 12px;padding-top:26px;padding-left:52px}
.sp-register-call-track{position:relative}
.sp-register-call-name{position:absolute;right:calc(100% + 10px);font-size:13px;line-height:25px;color:var(--sp-quiet);transition:color 120ms}
.sp-register-call-name[data-on]{color:var(--sp-ink);font-weight:700}
.sp-register-call-row{position:relative;height:25px}
.sp-register-call-shift{position:absolute;top:4px;height:17px;border-radius:5px;background:var(--sp-soft);transition:background-color 120ms,scale var(--sp-loose);border:1px solid var(--sp-line)}
.sp-register-call-shift[data-on]{background:var(--sp-tone);border-color:var(--sp-tone);scale:1 1.2}
.sp-register-call-rule{position:absolute;top:-6px;bottom:18px;width:2px;margin-left:-1px;background:var(--sp-ink);border-radius:1px;pointer-events:none}
.sp-register-call-time{position:absolute;top:-26px;translate:-50% 0;padding:2px 8px;border-radius:6px;background:var(--sp-ink);color:var(--sp-paper);font-size:12px;font-weight:700;pointer-events:none}
.sp-register-call-hours{position:relative;height:18px;font-size:12px;color:var(--sp-quiet)}
.sp-register-call-hours span{position:absolute;bottom:0;translate:-50% 0}
.sp-register-call-range{position:absolute;inset:0 0 18px 0;width:100%;height:auto;appearance:none;background:none;cursor:ew-resize;touch-action:pan-y;border-radius:8px}
.sp-register-call-range::-webkit-slider-thumb{appearance:none;width:1px;height:1px}
.sp-register-call-range::-moz-range-thumb{width:1px;height:1px;border:0;opacity:0}
.sp-register-call-book{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:start;padding:12px;min-height:100px;border-radius:12px;background:var(--sp-card)}
.sp-register-call-head{display:grid;justify-items:center;min-width:52px;font-size:12px;color:var(--sp-quiet)}
.sp-register-call-head b{display:block;height:40px;overflow:clip;font-size:34px;line-height:40px;font-weight:750;color:var(--sp-ink)}
.sp-register-call-head b span{display:block;animation:sp-register-call-roll var(--sp-move) both}
.sp-register-call-list{display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px}
.sp-register-call-list{position:relative}
.sp-register-call-list li{padding:3px 10px;border-radius:999px;background:var(--sp-soft);font-size:13px;font-weight:550;border:1px solid transparent}
@keyframes sp-register-call-roll{from{translate:0 var(--from)}}
@media (prefers-reduced-motion:reduce){.sp-register-call-shift{transition:background-color 120ms}.sp-register-call-head b span{animation:none}}
@media (forced-colors:active){.sp-register-call-shift{border-color:CanvasText}.sp-register-call-shift[data-on]{forced-color-adjust:none;background:Highlight}.sp-register-call-rule{forced-color-adjust:none;background:CanvasText}}
`;

export interface RegisterCallProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One shift per person, with times like 08:30. */
  shifts: readonly { name: string; from: string; to: string }[];
  /** Where the rule stands at first. */
  start?: string;
}

const minutes = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clock = (value: number): string => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

/** Shifts on one day, and a rule you drag across them. Each shift it touches calls its name into the register, with a head count. */
export function RegisterCall({ label, shifts, start = '08:00', className, ...props }: RegisterCallProps) {
  const [{ time, rising }, setRule] = useState({ time: minutes(start), rising: true });
  const open = Math.floor(Math.min(...shifts.map(({ from }) => minutes(from))) / 60) * 60;
  const close = Math.ceil(Math.max(...shifts.map(({ to }) => minutes(to))) / 60) * 60;
  const share = (value: number): number => ((value - open) / (close - open || 1)) * 100;
  const here = shifts.filter(({ from, to }) => time >= minutes(from) && time < minutes(to));
  const chips = useRef(new Map<string, HTMLElement>());
  // Where each name sat last time, so the ones who stay slide up instead of jumping.
  const seats = useRef(new Map<string, [number, number]>());

  useLayoutEffect(() => {
    let late = 0;
    const now = new Map<string, [number, number]>();
    for (const { name } of here) {
      const chip = chips.current.get(name);
      if (!chip) continue;
      const seat: [number, number] = [chip.offsetLeft, chip.offsetTop];
      const old = seats.current.get(name);
      now.set(name, seat);
      if (!old) {
        // A called name drops into its seat from the side of the chart, one after the other. It never crosses the bars.
        if (seats.current.size || late) animate(chip, { translate: ['0 -18px', '0 0'], scale: ['.5', '1'], opacity: [0, 1] }, { spring: 'loose', delay: late, fill: 'backwards' });
        late += 40;
      } else if (old[0] !== seat[0] || old[1] !== seat[1]) animate(chip, { translate: [`${old[0] - seat[0]}px ${old[1] - seat[1]}px`, '0 0'] }, { spring: 'move' });
    }
    seats.current = now;
  });

  const said = `${clock(time)}: ${here.length} in${here.length ? `, ${here.map(({ name }) => name).join(', ')}` : ''}`;
  const step = Math.max(2, Math.round((close - open) / 240)) * 60;

  return (
    <>
      <Style name="register-call">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-register-call', className)}>
        <div className="sp-register-call-day">
          <div className="sp-register-call-track">
            <span className="sp-register-call-time" style={{ left: `${share(time)}%` }}>{clock(time)}</span>
            {shifts.map(({ name, from, to }) => {
              const on = (time >= minutes(from) && time < minutes(to)) || undefined;
              return (
                <div key={name} className="sp-register-call-row" aria-hidden="true">
                  <span className="sp-register-call-name" data-on={on}>{name}</span>
                  <span className="sp-register-call-shift" data-on={on} style={{ left: `${share(minutes(from))}%`, width: `${share(minutes(to)) - share(minutes(from))}%` }} />
                </div>
              );
            })}
            <div className="sp-register-call-hours" aria-hidden="true">
              {Array.from({ length: Math.floor((close - open) / step) + 1 }, (_, index) => open + index * step).map((value) => (
                <span key={value} style={{ left: `${share(value)}%` }}>{clock(value).slice(0, 2)}</span>
              ))}
            </div>
            <span className="sp-register-call-rule" style={{ left: `${share(time)}%` }} />
            <input
              type="range"
              className="sp-register-call-range"
              data-grab=""
              aria-label="Time of day"
              aria-valuetext={said}
              min={open}
              max={close}
              step={15}
              value={time}
              onChange={(event) => {
                const next = Number(event.target.value);
                setRule({ time: next, rising: next > time });
              }}
            />
          </div>
        </div>
        <div className="sp-register-call-book">
          <p className="sp-register-call-head" aria-hidden="true">
            <b>
              <span key={here.length} style={vars({ '--from': rising ? '100%' : '-100%' })}>{here.length}</span>
            </b>
            in
          </p>
          <ul className="sp-register-call-list" aria-label={`In at ${clock(time)}`}>
            {here.map(({ name }) => (
              <li key={name} ref={(element) => void (element && chips.current.set(name, element))}>{name}</li>
            ))}
          </ul>
        </div>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">From</th>
                <th scope="col">To</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map(({ name, from, to }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{from}</td>
                  <td>{to}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
