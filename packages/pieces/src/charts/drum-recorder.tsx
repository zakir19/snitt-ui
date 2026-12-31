'use client';

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { formatNumber } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-drum-recorder{display:grid;gap:4px;width:100%;margin:0;color:var(--sp-ink);font-variant-numeric:tabular-nums;direction:ltr}
.sp-drum-recorder-head{display:flex;align-items:flex-end;justify-content:space-between;gap:8px}
.sp-drum-recorder-head b{display:block;font-size:40px;line-height:1;letter-spacing:-.03em}
.sp-drum-recorder-head span{color:var(--sp-quiet);font-size:13px}
.sp-drum-recorder-keys{display:flex;gap:6px}
.sp-drum-recorder-key{white-space:nowrap;min-height:36px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press),opacity 150ms}
.sp-drum-recorder-key:active{scale:.95}
.sp-drum-recorder-key[data-off]{opacity:0;visibility:hidden}
.sp-drum-recorder-stage{position:relative;height:var(--h)}
.sp-drum-recorder-grab{position:absolute;inset:0;touch-action:pan-y;cursor:grab;border-radius:10px}
.sp-drum-recorder-grab:active{cursor:grabbing}
@media (prefers-reduced-motion:reduce){.sp-drum-recorder-key{transition:none}}
`;

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** One turn of the drum holds six days. */
const PER_HOUR = (Math.PI * 2) / 144;
/** Where the pen touches, a little right of the front, so more of the past is in sight. */
const PEN = 0.62;
const BACK = 96;

export interface DrumRecorderProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the pen records, in words. */
  label: string;
  /** What a value counts, such as “visitors”. */
  unit: string;
  /** The reading at an hour. Hour 0 is a Monday at midnight. */
  value: (hour: number) => number;
  /** The top of the paper. */
  max: number;
  /** The hour it is when the recorder starts. */
  now: number;
  /** Height of the drum in pixels. */
  height?: number;
}

const clock = (hour: number): string => `${DAYS[Math.floor(hour / 24) % 7]} ${String(Math.floor(hour % 24)).padStart(2, '0')}:00`;

interface Turn {
  /** Hours the recorder has run. */
  run: number;
  /** Hours the drum is wound back. */
  back: number;
  spin: number;
  homing: boolean;
  held: boolean;
}

/** A pen traces the live value onto a turning drum. Spin it back and earlier days come curving round from behind. */
export function DrumRecorder({ label, unit, value, max, now, height = 270, className, ...props }: DrumRecorderProps) {
  const turn = useRef<Turn>({ run: 0, back: 0, spin: 0, homing: false, held: false });
  const [read, setRead] = useState({ hour: now, back: 0 });
  const [paused, setPaused] = useState(false);
  const wake = useRef<() => void>(null);
  const drag = useRef<{ x: number; back: number; time: number; reach: number } | null>(null);
  const table = useId();

  const setBack = (next: number): void => {
    turn.current.back = Math.max(0, Math.min(BACK, next));
    turn.current.homing = false;
    wake.current?.();
  };

  const draw = ({ context: c, width, height: h, colors, delta, still }: Painting<undefined>): boolean => {
    const state = turn.current;
    if (!paused && !still) state.run += delta * 0.8;
    if (!state.held) {
      if (state.homing) state.back = still ? 0 : state.back * Math.exp(-delta * 6);
      else state.back = Math.max(0, Math.min(BACK, state.back + state.spin * delta));
      state.spin *= Math.exp(-delta * 3.5);
      if (state.back < 0.2 && state.homing) [state.back, state.homing] = [0, false];
    }
    const head = now + state.run - state.back;
    const at = Math.round(head);
    if (at !== Math.round(read.hour) || (state.back > 0.5) !== (read.back > 0.5)) setRead({ hour: head, back: state.back });

    const R = Math.min(width * 0.4, 190);
    const cx = 34 + R;
    const tilt = R * 0.17;
    const top = tilt + 16;
    const bottom = h - tilt - 14;
    const X = (angle: number): number => cx + R * Math.sin(angle);
    const Y = (v: number, angle: number): number => bottom - 22 - (v / max) * (bottom - top - 34) + tilt * Math.cos(angle);
    const rim = (y: number, from = -Math.PI / 2, to = Math.PI / 2): void => {
      for (let index = 0; index <= 32; index += 1) {
        const angle = from + ((to - from) * index) / 32;
        c[index ? 'lineTo' : 'moveTo'](X(angle), y + tilt * Math.cos(angle));
      }
    };
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // The base plate the drum turns on.
    c.fillStyle = colors.ink;
    c.beginPath();
    c.ellipse(cx, bottom + 9, R + 9, tilt + 3, 0, 0, Math.PI * 2);
    c.fill();

    c.beginPath();
    c.moveTo(cx - R, top);
    rim(bottom);
    c.lineTo(cx + R, top);
    c.ellipse(cx, top, R, tilt, 0, 0, Math.PI, false);
    c.closePath();
    c.fillStyle = colors.card;
    c.fill();
    c.save();
    c.clip();

    // Grid on the paper: a line every six hours and a day name after every midnight.
    const first = Math.floor((head - (PEN + Math.PI / 2) / PER_HOUR) / 6) * 6;
    c.font = '600 12px system-ui,sans-serif';
    c.textAlign = 'left';
    for (let hour = first; hour < head + (Math.PI / 2 - PEN) / PER_HOUR; hour += 6) {
      const angle = PEN - (head - hour) * PER_HOUR;
      if (Math.abs(angle) > Math.PI / 2) continue;
      const midnight = hour % 24 === 0;
      c.strokeStyle = midnight ? colors.edge : colors.line;
      c.lineWidth = midnight ? 1.5 : 1;
      c.beginPath();
      c.moveTo(X(angle), top);
      c.lineTo(X(angle), bottom + tilt * Math.cos(angle));
      c.stroke();
      if (midnight && Math.cos(angle) > 0.2) {
        c.save();
        c.translate(X(angle) + 4 * Math.cos(angle), bottom - 6 + tilt * Math.cos(angle));
        c.scale(Math.cos(angle), 1);
        c.fillStyle = colors.quiet;
        c.fillText(DAYS[(hour / 24) % 7] ?? '', 0, 0);
        c.restore();
      }
    }
    c.strokeStyle = colors.line;
    c.lineWidth = 1;
    for (let v = 0; v <= max; v += max / 4) {
      c.beginPath();
      rim(Y(v, 0) - tilt);
      c.stroke();
    }

    // The trace, from the oldest hour in sight to the newest one there is.
    c.strokeStyle = colors.tone;
    c.lineWidth = 2.5;
    c.beginPath();
    const newest = now + state.run;
    let drawing = false;
    for (let hour = head - (PEN + Math.PI / 2) / PER_HOUR; hour <= newest + 0.5; hour += 0.5) {
      const t = Math.min(hour, newest);
      const angle = PEN - (head - t) * PER_HOUR;
      if (angle > Math.PI / 2) break;
      c[drawing ? 'lineTo' : 'moveTo'](X(angle), Y(value(t), angle));
      drawing = true;
    }
    c.stroke();

    // Round things get darker towards their sides.
    const shade = c.createLinearGradient(cx - R, 0, cx + R, 0);
    for (const [stop, dark] of [[0, 0.3], [0.16, 0.07], [0.42, 0], [0.8, 0.07], [1, 0.3]] as const) shade.addColorStop(stop, `rgb(0 0 0 / ${dark})`);
    c.fillStyle = shade;
    c.fillRect(cx - R, 0, R * 2, h);
    c.restore();

    c.strokeStyle = colors.ink;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(cx - R, top);
    rim(bottom);
    c.lineTo(cx + R, top);
    c.stroke();
    // Lid with a knob. Its spokes show that it turns.
    c.fillStyle = colors.soft;
    c.beginPath();
    c.ellipse(cx, top, R, tilt, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    for (let spoke = 0; spoke < 6; spoke += 1) {
      const angle = (spoke * Math.PI) / 3 + head * PER_HOUR;
      c.beginPath();
      c.moveTo(cx + Math.sin(angle) * R * 0.2, top + Math.cos(angle) * tilt * 0.2);
      c.lineTo(cx + Math.sin(angle) * R * 0.86, top + Math.cos(angle) * tilt * 0.86);
      c.stroke();
    }
    c.fillStyle = colors.ink;
    c.beginPath();
    c.ellipse(cx, top, R * 0.14, tilt * 0.4, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = colors.quiet;
    c.textAlign = 'right';
    c.font = '12px system-ui,sans-serif';
    for (let v = 0; v <= max; v += max / 4) c.fillText(formatNumber(v), cx - R - 6, Y(v, 0) - tilt + 4);

    // The pen arm, held at the side, with its nib on the paper.
    const px = X(PEN);
    const py = Y(value(head), PEN);
    const post = Math.min(width - 9, cx + R + 26);
    const pivot = (top + bottom) / 2;
    c.strokeStyle = colors.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(post, bottom + 12);
    c.lineTo(post, pivot);
    c.lineTo(px + 8, py);
    c.stroke();
    c.fillStyle = colors.ink;
    c.beginPath();
    c.arc(post, pivot, 6, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + 14, py - 6);
    c.lineTo(px + 14, py + 6);
    c.closePath();
    c.fill();
    c.fillStyle = colors.tone;
    c.beginPath();
    c.arc(px, py, 4.5, 0, Math.PI * 2);
    c.fill();
    return !paused || state.held || state.homing || Math.abs(state.spin) > 0.3;
  };

  const key = (event: KeyboardEvent): void => {
    const back = turn.current.back;
    const to = { ArrowLeft: back + 3, ArrowDown: back + 3, ArrowRight: back - 3, ArrowUp: back - 3, PageDown: back + 24, PageUp: back - 24, Home: BACK, End: 0 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setBack(to);
  };
  const reading = Math.round(value(read.hour));
  const past = read.back > 0.5;

  return (
    <>
      <Style name="drum-recorder">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-drum-recorder', className)}>
        <div className="sp-drum-recorder-head">
          <div>
            <b>{formatNumber(reading)}</b>
            <span>
              {unit}
              <br />
              {past ? clock(read.hour) : 'right now'}
            </span>
          </div>
          <div className="sp-drum-recorder-keys">
            <button
              type="button"
              className="sp-drum-recorder-key"
              data-off={past ? undefined : ''}
              onClick={() => {
                turn.current.homing = true;
                wake.current?.();
              }}
            >
              Back to now
            </button>
            <button
              type="button"
              className="sp-drum-recorder-key"
              onClick={() => {
                setPaused(!paused);
                wake.current?.();
              }}
            >
              {paused ? 'Play' : 'Pause'}
            </button>
          </div>
        </div>
        <div className="sp-drum-recorder-stage" style={{ height }}>
          <Canvas draw={draw} still={0} wakeRef={wake} />
          <div
            className="sp-drum-recorder-grab"
            data-grab=""
            role="slider"
            tabIndex={0}
            aria-label="Spin the drum back"
            aria-describedby={table}
            aria-valuemin={0}
            aria-valuemax={BACK}
            aria-valuenow={Math.round(read.back)}
            aria-valuetext={`${clock(read.hour)}: ${reading} ${unit}`}
            onKeyDown={key}
            onPointerDown={(event: PointerEvent<HTMLElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              const radius = Math.min(event.currentTarget.offsetWidth * 0.4, 190);
              drag.current = { x: event.clientX, back: turn.current.back, time: event.timeStamp, reach: radius * PER_HOUR * 0.6 };
              turn.current.held = true;
              turn.current.spin = 0;
              wake.current?.();
            }}
            onPointerMove={(event) => {
              const held = drag.current;
              if (!held) return;
              const before = turn.current.back;
              setBack(held.back + (event.clientX - held.x) / held.reach);
              turn.current.spin = (turn.current.back - before) / Math.max(0.016, (event.timeStamp - held.time) / 1000);
              held.time = event.timeStamp;
            }}
            onPointerUp={() => {
              drag.current = null;
              turn.current.held = false;
            }}
            onPointerCancel={() => {
              drag.current = null;
              turn.current.held = false;
            }}
          />
        </div>
        <div className="sp-sr" id={table}>
          <table>
            <caption>{label}, every six hours over the last two days</caption>
            <tbody>
              {Array.from({ length: 9 }, (_, index) => {
                const hour = now - (8 - index) * 6;
                return (
                  <tr key={hour}>
                    <th scope="row">{clock(hour)}</th>
                    <td>{Math.round(value(hour))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
