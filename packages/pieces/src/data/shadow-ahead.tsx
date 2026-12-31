'use client';

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { formatNumber } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - usage is read left to right like a ruler, with the sun on its left
const css = `
.sp-shadow-ahead{display:grid;gap:6px;width:min(100%,340px);color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-shadow-ahead-name{font-size:14px;font-weight:600;display:flex;justify-content:space-between;gap:8px}
.sp-shadow-ahead-name span{color:var(--sp-quiet);font-weight:400}
.sp-shadow-ahead-scene{position:relative;direction:ltr}
.sp-shadow-ahead-scene svg{width:100%;height:auto;overflow:visible}
.sp-shadow-ahead-floor{fill:light-dark(var(--sp-soft),color-mix(in oklab,var(--sp-soft),var(--sp-ink) 14%))}
.sp-shadow-ahead-front{fill:var(--sp-1)}
.sp-shadow-ahead-top{fill:color-mix(in oklab,var(--sp-1) 62%,#fff)}
.sp-shadow-ahead-side{fill:color-mix(in oklab,var(--sp-1) 68%,#000)}
.sp-shadow-ahead-sun{fill:var(--sp-2)}
.sp-shadow-ahead-halo{fill:var(--sp-2);opacity:.2}
.sp-shadow-ahead-day{stroke:var(--sp-edge);stroke-width:1.5}
.sp-shadow-ahead-over{fill:var(--sp-bad)}
.sp-shadow-ahead-edge{fill:none;stroke:var(--sp-ink);stroke-width:1.5;stroke-dasharray:4 3}
.sp-shadow-ahead-post{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round}
.sp-shadow-ahead-scene text{fill:var(--sp-quiet);font-size:12px}
.sp-shadow-ahead-grip{position:absolute;width:44px;height:44px;margin:-22px;border-radius:50%;cursor:ew-resize;touch-action:pan-y;user-select:none}
.sp-shadow-ahead-grip::after{content:'';position:absolute;inset:13px;border-radius:50%;background:var(--sp-card);border:3px solid var(--sp-ink);transition:scale var(--sp-press)}
.sp-shadow-ahead-grip:is(:hover,:active,:focus-visible)::after{scale:1.3}
.sp-shadow-ahead-say{margin:0;min-height:3em;font-size:14px;line-height:1.5}
.sp-shadow-ahead-say strong{display:block}
.sp-shadow-ahead-say[data-over] strong{color:var(--sp-bad-ink)}
.sp-shadow-ahead-say span{color:var(--sp-quiet)}
.sp-shadow-ahead button{text-decoration:underline;font-size:13px;font-weight:600;margin-inline-start:8px}
@media (prefers-reduced-motion:reduce){.sp-shadow-ahead-grip::after{transition:none}}
@media (forced-colors:active){.sp-shadow-ahead-front{fill:CanvasText}.sp-shadow-ahead-over{fill:GrayText}}
`;

export interface ShadowAheadProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What is being used up, such as “Photo storage”. */
  label: string;
  /** Used so far in this period. */
  used: number;
  /** What the period allows. */
  limit: number;
  /** Written after a number, such as “GB”. */
  unit: string;
  /** Which day of the period it is, from 1. */
  day: number;
  /** Days in the period. */
  days: number;
}

/** 0 on the track, and where the limit stands. */
const START = 4;
const POST = 244;
const GROUND = 112;
/** The floor runs back up and to the right, so everything on it leans that way. */
const LEAN = 30;
const DEEP = 26;
const TALL = 38;
/** How high up the post a shadow can reach. */
const CLIMB = 74;

/** A usage meter that casts its forecast as a long evening shadow. Heading over the limit, the shadow climbs the post. Drag its tip to try another pace. */
export function ShadowAhead({ label, used, limit, unit, day, days, className, ...props }: ShadowAheadProps) {
  const [trial, setTrial] = useState<number | null>(null);
  const dusk = useId().replace(/[^\w-]/g, '');
  const scene = useRef<HTMLDivElement>(null);
  const left = Math.max(1, days - day);
  const today = used / Math.max(1, day);
  const pace = trial ?? today;
  const end = used + pace * left;
  const over = end - limit;
  const x = (value: number): number => START + (value / limit) * (POST - START);
  const block = x(Math.min(used, limit));
  const tip = Math.min(x(end), POST);
  // What does not fit on the floor goes up the post.
  const climb = Math.max(0, Math.min(CLIMB, (x(end) - POST) * 1.6));
  const ceiling = Math.max(used, limit * (1 + CLIMB / 1.6 / (POST - START)));
  const round = (value: number): string => formatNumber(value, { maximumFractionDigits: value < 10 ? 1 : 0 });
  const full = over > 0 ? Math.ceil((limit - used) / pace) + day : null;

  const reach = (value: number): void => setTrial((Math.max(used, Math.min(ceiling, value)) - used) / left);
  const drag = (event: PointerEvent<HTMLElement>): void => {
    const box = scene.current?.getBoundingClientRect();
    if (!box || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const at = ((event.clientX - box.left) / box.width) * 300 - LEAN / 2;
    reach(((at - START) / (POST - START)) * limit);
  };
  const keys = (event: KeyboardEvent): void => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (event.key === 'Escape') setTrial(null);
    if (!step) return;
    event.preventDefault();
    reach(end + (step * limit) / 50);
  };

  /** A strip lying on the floor between two places on the track. */
  const floor = (from: number, to: number) => `M${from} ${GROUND}H${to}L${to + LEAN} ${GROUND - DEEP}H${from + LEAN}Z`;
  const grip = { x: tip + LEAN / 2 + (climb ? LEAN / 2 : 0), y: GROUND - DEEP / 2 - (climb ? climb + DEEP / 2 : 0) };

  return (
    <>
      <Style name="shadow-ahead">{css}</Style>
      <div {...props} className={classes('sp sp-shadow-ahead', className)}>
        <div className="sp-shadow-ahead-name">
          {label}
          <span>
            Day {day} of {days}
          </span>
        </div>
        <div ref={scene} className="sp-shadow-ahead-scene">
          <svg viewBox="0 0 300 134" role="img" aria-label={`${round(used)} of ${round(limit)} ${unit} used. Heading for ${round(end)} ${unit}.`}>
            <path className="sp-shadow-ahead-floor" d={floor(START, POST)} />
            {/* A low sun behind the block. It is why the shadow is long. */}
            <circle className="sp-shadow-ahead-halo" cx="20" cy="28" r="20" />
            <circle className="sp-shadow-ahead-sun" cx="20" cy="28" r="12" />
            {/* Dark at the foot of the block and thinner towards its end, as long shadows are. */}
            <linearGradient id={dusk} gradientUnits="userSpaceOnUse" x1={block} x2={tip + LEAN} y1="0" y2="0">
              <stop offset="0" stopColor="light-dark(#1b2440, #000)" stopOpacity=".85" />
              <stop offset="1" stopColor="light-dark(#1b2440, #000)" stopOpacity=".45" />
            </linearGradient>
            <path fill={`url(#${dusk})`} d={floor(block, tip)} />
            {/* A tick under the track for each day that is left, so the shadow can be counted without hatching it. */}
            {Array.from({ length: left - 1 }, (_, index) => x(used + pace * (index + 1)))
              .filter((at) => at < POST)
              .map((at) => (
                <path key={at} className="sp-shadow-ahead-day" d={`M${at} ${GROUND + 1}v4`} />
              ))}
            {/* The limit post: a wall the shadow can stand up against. */}
            <path className="sp-shadow-ahead-post" d={`M${POST} ${GROUND}V${GROUND - CLIMB - 4}L${POST + LEAN} ${GROUND - CLIMB - 4 - DEEP}V${GROUND - DEEP}Z`} />
            {climb > 0 ? (
              <path className="sp-shadow-ahead-over" d={`M${POST} ${GROUND}L${POST + LEAN} ${GROUND - DEEP}V${GROUND - DEEP - climb}L${POST} ${GROUND - climb}Z`} />
            ) : (
              <path className="sp-shadow-ahead-edge" d={`M${tip} ${GROUND}L${tip + LEAN} ${GROUND - DEEP}`} />
            )}
            <path className="sp-shadow-ahead-front" d={`M${START} ${GROUND}V${GROUND - TALL}H${block}V${GROUND}Z`} />
            <path className="sp-shadow-ahead-top" d={`M${START} ${GROUND - TALL}H${block}L${block + LEAN} ${GROUND - TALL - DEEP}H${START + LEAN}Z`} />
            <path className="sp-shadow-ahead-side" d={`M${block} ${GROUND}V${GROUND - TALL}L${block + LEAN} ${GROUND - TALL - DEEP}V${GROUND - DEEP}Z`} />
            <text x={START} y={GROUND + 18}>{`${round(used)} ${unit} used`}</text>
            <text x={POST} y={GROUND + 18} textAnchor="middle">{`${round(limit)} ${unit} limit`}</text>
          </svg>
          <span
            className="sp-shadow-ahead-grip"
            data-grab=""
            role="slider"
            tabIndex={0}
            aria-label={`Forecast for day ${days}`}
            aria-valuemin={Math.round(used)}
            aria-valuemax={Math.round(ceiling)}
            aria-valuenow={Math.round(end)}
            aria-valuetext={`${round(end)} ${unit} at ${round(pace)} ${unit} a day`}
            style={{ left: `${(grip.x / 3).toFixed(2)}%`, top: `${((grip.y / 134) * 100).toFixed(2)}%` }}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={drag}
            onKeyDown={keys}
          />
        </div>
        <p className="sp-shadow-ahead-say" data-over={over > 0 || undefined} role="status">
          <strong>{over > 0 ? `${round(over)} ${unit} over, full on day ${full}` : `Ends at ${round(end)} ${unit}, ${round(-over)} ${unit} to spare`}</strong>
          <span>
            {round(pace)} {unit} a day {trial === null ? 'so far' : 'from now'}
          </span>
          {trial !== null && (
            <button type="button" onClick={() => setTrial(null)}>
              Use today’s pace
            </button>
          )}
        </p>
      </div>
    </>
  );
}
