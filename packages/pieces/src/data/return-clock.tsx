'use client';

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-return-clock{display:grid;justify-items:center;width:min(100%,280px);color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-return-clock-hang{position:relative;width:220px;padding-top:34px;transform-origin:50% 4px;perspective:900px}
.sp-return-clock-hang[data-swing=a]{animation:sp-return-clock-swing 1500ms ease-in-out}
.sp-return-clock-hang[data-swing=b]{animation:sp-return-clock-sway 1500ms ease-in-out}
.sp-return-clock-string{position:absolute;inset-inline-start:0;top:0;width:220px;height:40px;fill:none;stroke:var(--sp-edge);stroke-width:1.5;overflow:visible}
.sp-return-clock-string circle{fill:var(--sp-ink);stroke:none}
.sp-return-clock-card{position:relative;height:236px;transform-style:preserve-3d;rotate:y 0deg;transition:rotate var(--sp-settle)}
.sp-return-clock-card[data-away]{rotate:y 180deg}
.sp-return-clock-side{position:absolute;inset:0;display:grid;justify-items:center;align-content:center;gap:6px;border-radius:14px;background:var(--sp-card);border:1.5px solid var(--sp-edge);backface-visibility:hidden;box-shadow:0 10px 22px -14px light-dark(oklch(.2 .03 260/.5),oklch(0 0 0/.9))}
.sp-return-clock-side::before{content:'';position:absolute;inset:7px;border:1.5px solid var(--sp-line);border-radius:8px;pointer-events:none}
.sp-return-clock-back{rotate:y 180deg;gap:4px}
.sp-return-clock-open{font-size:54px;font-weight:800;line-height:1;letter-spacing:-.02em}
.sp-return-clock-who{font-size:14px;color:var(--sp-quiet)}
.sp-return-clock-head{font-size:17px;font-weight:750;line-height:1.2}
.sp-return-clock-dial{position:relative;width:140px;height:140px;touch-action:none;user-select:none;direction:ltr}
.sp-return-clock-dial svg{width:100%;height:100%;overflow:visible}
.sp-return-clock-face{fill:var(--sp-paper);stroke:var(--sp-ink);stroke-width:2}
.sp-return-clock-wait{fill:var(--sp-tone-soft)}
.sp-return-clock-tick{stroke:var(--sp-ink);stroke-width:1.5;stroke-linecap:round}
.sp-return-clock-num{fill:var(--sp-ink);font-size:13px;font-weight:700;text-anchor:middle;dominant-baseline:central}
.sp-return-clock-now{fill:var(--sp-bad)}
.sp-return-clock-hand{transform:rotate(var(--a));transition:transform var(--sp-loose) var(--d,0ms)}
.sp-return-clock-hand path{fill:var(--sp-ink)}
.sp-return-clock-long path{fill:var(--sp-tone)}
.sp-return-clock-dial[data-held] .sp-return-clock-hand{transition:transform 60ms linear}
.sp-return-clock-grip{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px;border-radius:50%;cursor:grab;translate:var(--x) var(--y);transition:translate var(--sp-loose) var(--d,0ms)}
.sp-return-clock-dial[data-held],.sp-return-clock-dial[data-held] .sp-return-clock-grip{cursor:grabbing;transition:none}
.sp-return-clock-time{font-size:15px;font-weight:750;direction:ltr}
.sp-return-clock-left{font-size:14px;color:var(--sp-quiet);min-height:1.5em;margin-top:12px}
.sp-return-clock-button{min-height:40px;margin-top:8px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-return-clock-button:active{scale:.96}
@keyframes sp-return-clock-sway{18%{rotate:6deg}40%{rotate:-4deg}62%{rotate:2.200deg}82%{rotate:-1deg}}
@keyframes sp-return-clock-swing{18%{rotate:6deg}40%{rotate:-4deg}62%{rotate:2.200deg}82%{rotate:-1deg}}
@media (prefers-reduced-motion:reduce){.sp-return-clock-hang[data-swing]{animation:none}.sp-return-clock-card,.sp-return-clock-hand,.sp-return-clock-grip{transition:none}}
@media (forced-colors:active){.sp-return-clock-hand path,.sp-return-clock-now{fill:CanvasText}}
`;

export interface ReturnClockProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Who the card speaks for. */
  who?: string;
  /** How many minutes away the hands suggest at first. */
  minutes?: number;
  /** Whether the card starts turned to “Back at”. */
  defaultAway?: boolean;
  /** Called with the return time, such as `14:30`, or `null` when you are back. */
  onReturnChange?: (time: string | null) => void;
}

const clock = (total: number): string => {
  const day = ((Math.round(total) % 1440) + 1440) % 1440;
  return `${String(Math.floor(day / 60)).padStart(2, '0')}:${String(day % 60).padStart(2, '0')}`;
};

const point = (minute: number, radius: number): string => `${(Math.sin((minute * Math.PI) / 30) * radius).toFixed(2)} ${(-Math.cos((minute * Math.PI) / 30) * radius).toFixed(2)}`;

/** A shop door card that flips to “Back at”. Turn its card hands to when you will return, and watch the real time creep up to them. */
export function ReturnClock({ who = 'Maja Lindqvist', minutes = 45, defaultAway = false, onReturnChange, className, ...props }: ReturnClockProps) {
  // The server cannot know what time it is where you are, so it draws one in the early afternoon.
  const [now, setNow] = useState(13 * 60 + 10);
  const [away, setAway] = useState(defaultAway);
  const [back, setBack] = useState(() => 13 * 60 + 10 + minutes);
  const [held, setHeld] = useState(false);
  const [swings, setSwings] = useState(0);
  const last = useRef(0);
  const raw = useRef(back);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let first = true;
    const read = (): void => {
      // lint-ok: chance - read after mounting only, the server sends a fixed time
      const date = new Date();
      const time = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
      setNow(time);
      if (first) {
        setBack(Math.ceil((time + minutes) / 5) * 5);
        first = false;
      }
      timer = setTimeout(read, 1000);
    };
    read();
    return () => clearTimeout(timer);
  }, [minutes]);

  const wait = Math.max(0, back - now);
  const choose = (value: number): void => {
    const next = Math.max(Math.ceil((now + 1) / 5) * 5, Math.min(value, now + 720));
    const snapped = Math.round(next / 5) * 5;
    if (snapped === back) return;
    setBack(snapped);
    onReturnChange?.(clock(snapped));
  };
  const angle = (event: PointerEvent<HTMLElement>): number => {
    const box = event.currentTarget.getBoundingClientRect();
    return (Math.atan2(event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY) * 180) / Math.PI;
  };
  const turn = (event: PointerEvent<HTMLElement>): void => {
    if (!held) return;
    const next = angle(event);
    // The short way round, so passing twelve carries the hour hand with it.
    raw.current += (((next - last.current + 540) % 360) - 180) / 6;
    last.current = next;
    choose(raw.current);
  };
  const keys = (event: KeyboardEvent): void => {
    const step = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 60, PageDown: -60 }[event.key];
    if (!step) return;
    event.preventDefault();
    choose(back + step);
  };

  // At the front the hands show now, so turning the card lets them swing to the return time.
  const shown = away ? back : now;
  const delay = held ? '0ms' : '220ms';
  const left = wait >= 90 ? `${Math.floor(wait / 60)} h ${Math.round(wait % 60)} min` : `${Math.ceil(wait)} min`;

  return (
    <>
      <Style name="return-clock">{css}</Style>
      <div {...props} className={classes('sp sp-return-clock', className)}>
        {/* Two names for one swing, so every turn of the card starts it again without rebuilding the card. */}
        <div className="sp-return-clock-hang" data-swing={swings ? (swings % 2 ? 'a' : 'b') : undefined}>
          <svg className="sp-return-clock-string" viewBox="0 0 220 40" aria-hidden="true">
            <path d="M46 40 110 4 174 40" />
            <circle cx="110" cy="4" r="4" />
          </svg>
          <div className="sp-return-clock-card" data-away={away || undefined}>
            <div className="sp-return-clock-side" inert={away}>
              <span className="sp-return-clock-open">Open</span>
              <span className="sp-return-clock-who">{who}</span>
            </div>
            <div className="sp-return-clock-side sp-return-clock-back" inert={!away}>
              <span className="sp-return-clock-head">Back at</span>
              <div
                className="sp-return-clock-dial"
                data-held={held || undefined}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  last.current = angle(event);
                  raw.current = back;
                  setHeld(true);
                }}
                onPointerMove={turn}
                onPointerUp={() => setHeld(false)}
                onPointerCancel={() => setHeld(false)}
              >
                <svg viewBox="-60 -60 120 120" aria-hidden="true">
                  <circle className="sp-return-clock-face" r="58" />
                  {away && wait > 0 && (wait >= 60 ? <circle className="sp-return-clock-wait" r="54" /> : <path className="sp-return-clock-wait" d={`M0 0L${point(now % 60, 54)}A54 54 0 ${wait > 30 ? 1 : 0} 1 ${point(back % 60, 54)}Z`} />)}
                  {Array.from({ length: 12 }, (_, hour) =>
                    hour % 3 ? <path key={hour} className="sp-return-clock-tick" d={`M${point(hour * 5, 49)}L${point(hour * 5, 53)}`} /> : null,
                  )}
                  {[12, 3, 6, 9].map((hour) => (
                    <text key={hour} className="sp-return-clock-num" x={point(hour * 5, 46).split(' ')[0]} y={point(hour * 5, 46).split(' ')[1]}>
                      {hour}
                    </text>
                  ))}
                  <path className="sp-return-clock-now" d="M0-52-5-62H5Z" transform={`rotate(${((now % 60) * 6).toFixed(1)})`} />
                  <g className="sp-return-clock-hand" style={vars({ '--a': `${shown / 2}deg`, '--d': delay })}>
                    <path d="M-4 8-5-18 0-27 5-18 4 8Z" />
                  </g>
                  <g className="sp-return-clock-hand sp-return-clock-long" style={vars({ '--a': `${shown * 6}deg`, '--d': delay })}>
                    <path d="M-3 10-3.500-28-7-28 0-41 7-28 3.500-28 3 10Z" />
                  </g>
                  <circle r="4" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="2" />
                </svg>
                <span
                  className="sp-return-clock-grip"
                  data-grab=""
                  role={away ? 'slider' : undefined}
                  tabIndex={away ? 0 : undefined}
                  aria-label="Return time"
                  aria-valuemin={0}
                  aria-valuemax={720}
                  aria-valuenow={Math.round(wait)}
                  aria-valuetext={`${clock(back)}, in ${left}`}
                  style={vars({ '--x': `${(Math.sin((back * Math.PI) / 30) * 38).toFixed(1)}px`, '--y': `${(-Math.cos((back * Math.PI) / 30) * 38).toFixed(1)}px`, '--d': delay })}
                  onKeyDown={keys}
                />
              </div>
              <span className="sp-return-clock-time">{clock(back)}</span>
            </div>
          </div>
        </div>
        <span className="sp-return-clock-left" role="status">
          {away ? (wait > 0 ? `${who.split(' ')[0]} is back in ${left}` : `${who.split(' ')[0]} is due back now`) : 'Here and taking calls'}
        </span>
        <button
          type="button"
          className="sp-return-clock-button"
          onClick={() => {
            const next = !away;
            setAway(next);
            setSwings((value) => value + 1);
            const time = back > now + 1 ? back : Math.ceil((now + minutes) / 5) * 5;
            setBack(time);
            onReturnChange?.(next ? clock(time) : null);
          }}
        >
          {away ? 'I am back' : 'Step out'}
        </button>
      </div>
    </>
  );
}
