'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { formatNumber } from '../kit/scale.ts';
import { animate } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a number line is always drawn left to right
const css = `
.sp-slack-points{display:grid;gap:4px;width:100%;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-slack-points-note{min-height:2.9em;font-size:13px;line-height:1.45;color:var(--sp-quiet);text-wrap:balance}
.sp-slack-points-row{display:grid;grid-template-columns:1fr auto;column-gap:12px;align-items:baseline}
.sp-slack-points-name{font-size:14px;font-weight:550}
.sp-slack-points-value{font-size:14px;font-weight:700;direction:ltr}
.sp-slack-points-board{container-type:inline-size;grid-column:1/-1;position:relative;height:40px;margin-inline:14px;direction:ltr}
.sp-slack-points-zero{position:absolute;top:0;bottom:0;width:0;border-left:1.5px dashed var(--sp-edge)}
.sp-slack-points-slot{position:absolute;top:11px;height:18px;margin-inline:-13px;border-radius:9px;background:var(--sp-soft);border:1.5px solid var(--sp-edge);box-shadow:inset 0 3px 4px light-dark(oklch(.2 .02 260/.18),oklch(0 0 0/.6))}
.sp-slack-points-true{position:absolute;top:30px;width:2px;height:8px;margin-left:-1px;border-radius:1px;background:var(--sp-ink)}
.sp-slack-points-peg{position:absolute;left:0;top:8px;width:24px;height:24px;margin-left:-12px;border-radius:50%;background:var(--sp-tone);box-shadow:0 3px 5px oklch(.2 .02 260/.35),inset 0 0 0 1.5px var(--sp-ink);translate:calc(var(--at)*100cqw) 0;touch-action:none;cursor:grab;transition:translate var(--sp-loose),scale var(--sp-press),box-shadow var(--sp-press)}
.sp-slack-points-peg[data-held]{cursor:grabbing;scale:1.15;box-shadow:0 7px 10px oklch(.2 .02 260/.3),inset 0 0 0 1.5px var(--sp-ink);transition:translate 40ms linear,scale var(--sp-press),box-shadow var(--sp-press)}
.sp-slack-points-peg::before{content:'';position:absolute;inset:-10px}
.sp-slack-points-peg::after{content:'';position:absolute;inset:6px;border-radius:50%;border:1.5px solid var(--sp-on-tone);opacity:.8}
.sp-slack-points-knock{position:absolute;top:5px;width:12px;height:30px;margin-left:-6px;opacity:0;pointer-events:none}
.sp-slack-points-knock path{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round}
.sp-slack-points-none{position:absolute;translate:-50% 0}
.sp-slack-points-axis{position:relative;display:flex;justify-content:space-between;margin-inline:14px;font-size:12px;color:var(--sp-quiet);direction:ltr}
@media (prefers-reduced-motion:reduce){.sp-slack-points-peg,.sp-slack-points-peg[data-held]{transition:none}}
@media (forced-colors:active){.sp-slack-points-peg{forced-color-adjust:none;background:CanvasText;border:2px solid Canvas}}
`;

export interface SlackPointsProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One estimate per entry, with the ends of its confidence interval. */
  data: readonly { name: string; value: number; low: number; high: number }[];
  /** Written after a number, such as “%”. */
  unit?: string;
}

/** Estimates as pegs in slots. A peg slides as far as the data allows and stops with a knock at either end of its confidence interval. */
export function SlackPoints({ label, data, unit = '', className, ...props }: SlackPointsProps) {
  const [push, setPush] = useState<{ row: number; value: number } | null>(null);
  const [held, setHeld] = useState(false);
  const at = useRef<{ value: number; end: number }>({ value: 0, end: 0 });
  const boards = useRef<(HTMLSpanElement | null)[]>([]);
  const low = Math.floor(Math.min(0, ...data.map((entry) => entry.low)));
  const high = Math.ceil(Math.max(0, ...data.map((entry) => entry.high)));
  const share = (value: number): number => (value - low) / (high - low || 1);
  const place = (value: number): string => `${(share(value) * 100).toFixed(2)}%`;
  const say = (value: number): string => `${value > 0.05 ? '+' : value < -0.05 ? '−' : ''}${formatNumber(Math.abs(value), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${unit}`;

  /** Moves a peg, and knocks once when it runs into an end of its slot. */
  const slide = (row: number, wanted: number): void => {
    const entry = data[row];
    if (!entry) return;
    const value = Math.max(entry.low, Math.min(entry.high, wanted));
    const end = wanted <= entry.low ? -1 : wanted >= entry.high ? 1 : 0;
    if (end && end !== at.current.end) {
      const board = boards.current[row];
      animate(board, { translate: ['0 0', `${end * 5}px 0`, `${end * -2}px 0`, '0 0'] }, { duration: 240 });
      animate(board?.querySelector(`[data-end="${end}"]`), { opacity: [1, 1, 0], scale: ['0.6', '1.2', '1.3'] }, { duration: 420 });
    }
    at.current = { value, end };
    setPush({ row, value });
  };
  const fromPointer = (row: number, event: PointerEvent): void => {
    const box = boards.current[row]?.getBoundingClientRect();
    if (box) slide(row, low + ((event.clientX - box.left) / (box.width || 1)) * (high - low));
  };
  const rest = (): void => {
    at.current.end = 0;
    setHeld(false);
    setPush(null);
  };
  const keys = (row: number, event: KeyboardEvent): void => {
    const entry = data[row];
    if (!entry) return;
    const from = push?.row === row ? push.value : entry.value;
    const step = (entry.high - entry.low) / 8;
    const to = { ArrowRight: from + step, ArrowUp: from + step, ArrowLeft: from - step, ArrowDown: from - step, Home: entry.low, End: entry.high }[event.key];
    if (event.key === 'Escape') rest();
    if (to === undefined) return;
    event.preventDefault();
    slide(row, to);
  };
  const verdict = (): string => {
    const entry = push ? data[push.row] : undefined;
    if (!entry) return 'Push a peg as far as the data lets it go.';
    if (entry.low <= 0 && entry.high >= 0) return `${entry.name} can sit on zero. It may change nothing.`;
    return `${entry.name} never reaches zero: at least ${say(entry.low > 0 ? entry.low : entry.high)}.`;
  };

  return (
    <>
      <Style name="slack-points">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-slack-points', className)}>
        <p className="sp-slack-points-note" role="status">
          {verdict()}
        </p>
        {data.map((entry, row) => {
          const value = push?.row === row ? push.value : entry.value;
          return (
            <div key={entry.name} className="sp-slack-points-row">
              <span className="sp-slack-points-name">{entry.name}</span>
              <span className="sp-slack-points-value">{say(value)}</span>
              <span className="sp-slack-points-board" ref={(element) => void (boards.current[row] = element)}>
                <span className="sp-slack-points-zero" style={{ left: place(0) }} />
                <span className="sp-slack-points-slot" style={{ left: place(entry.low), width: `calc(${place(entry.high - entry.low + low)} + 26px)` }} />
                <span className="sp-slack-points-true" style={{ left: place(entry.value) }} />
                {[-1, 1].map((end) => (
                  <svg key={end} data-end={end} className="sp-slack-points-knock" style={{ left: `calc(${place(end < 0 ? entry.low : entry.high)} + ${end * 16}px)` }} viewBox="0 0 12 30" aria-hidden="true">
                    <path d={end < 0 ? 'M9 6L3 2M8 15H1M9 24l-6 4' : 'M3 6l6-4M4 15h7M3 24l6 4'} />
                  </svg>
                ))}
                <span
                  className="sp-slack-points-peg"
                  data-held={(held && push?.row === row) || undefined}
                  style={vars({ '--at': share(value).toFixed(4) })}
                  data-grab=""
                  role="slider"
                  tabIndex={0}
                  aria-label={`${entry.name}: estimate ${say(entry.value)}, between ${say(entry.low)} and ${say(entry.high)}`}
                  aria-valuemin={entry.low}
                  aria-valuemax={entry.high}
                  aria-valuenow={Number(value.toFixed(2))}
                  aria-valuetext={say(value)}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    at.current.end = 0;
                    setHeld(true);
                    fromPointer(row, event);
                  }}
                  onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && fromPointer(row, event)}
                  onPointerUp={rest}
                  onPointerCancel={rest}
                  onKeyDown={(event) => keys(row, event)}
                  onBlur={rest}
                />
              </span>
            </div>
          );
        })}
        <div className="sp-slack-points-axis" aria-hidden="true">
          <span>{say(low)}</span>
          <span className="sp-slack-points-none" style={{ left: place(0) }}>
            0
          </span>
          <span>{say(high)}</span>
        </div>
        {/* A table ignores a width of one pixel, so the box around it does the hiding. */}
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Change</th>
                <th scope="col">Estimate</th>
                <th scope="col">Lowest</th>
                <th scope="col">Highest</th>
              </tr>
            </thead>
            <tbody>
              {data.map((entry) => (
                <tr key={entry.name}>
                  <th scope="row">{entry.name}</th>
                  <td>{say(entry.value)}</td>
                  <td>{say(entry.low)}</td>
                  <td>{say(entry.high)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
