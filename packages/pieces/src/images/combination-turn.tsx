'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** Outer edge and inner edge of each ring, in percent of the radius. */
const RINGS = [
  [100, 68],
  [68, 38],
  [38, 0],
] as const;
const DETENTS = 12;
/** How many clicks each ring starts out of line. */
const START = [-2, 2, -3] as const;

const away = (turn: number): number => ((turn % DETENTS) + DETENTS) % DETENTS;
/** A ring of the picture and nothing else, with a hair of soft edge so it does not look sawn. */
const annulus = ([outer, inner]: readonly [number, number]): string =>
  `radial-gradient(closest-side,${inner ? `#0000 calc(${inner}% - 1.6px),#000 calc(${inner}% - 1px),` : '#000 0,'}#000 calc(${outer}% - .6px),#0000 ${outer}%)`;

const css = `
.sp-combination-turn{--case:light-dark(#171a21,#3b404d);display:grid;gap:14px;justify-items:center;width:min(100%,300px);color:var(--sp-ink);text-align:center}
.sp-combination-turn-case{position:relative;width:100%;aspect-ratio:1;padding:16px;border-radius:50%;background:var(--case);box-shadow:0 6px 16px rgb(0 0 0/.3);transition:scale var(--sp-loose),box-shadow 400ms}
.sp-combination-turn-mark{position:absolute;z-index:3;top:1px;left:50%;margin-left:-9px;width:18px;height:14px;background:var(--sp-tone);clip-path:polygon(0 0,100% 0,50% 100%);transition:translate var(--sp-loose)} /* lint-ok: physical - a dial has its mark at twelve o'clock */
.sp-combination-turn-dial{position:relative;width:100%;height:100%;border-radius:50%;overflow:clip;touch-action:none;cursor:grab;user-select:none}
.sp-combination-turn-dial:active{cursor:grabbing}
.sp-combination-turn-ring,.sp-combination-turn-gap,.sp-combination-turn-grip{position:absolute;inset:0;border-radius:50%}
.sp-combination-turn-ring{transition:rotate var(--sp-pop),filter 240ms}
.sp-combination-turn-ring>*{width:100%;height:100%}
.sp-combination-turn-tick{position:absolute;left:50%;width:4px;height:12px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 0 1px rgb(0 0 0/.55)} /* lint-ok: physical - centred */
.sp-combination-turn-gap{border:3px solid var(--case);pointer-events:none;transition:opacity 360ms,scale var(--sp-loose)}
.sp-combination-turn-grip{pointer-events:none}
.sp-combination-turn .sp-combination-turn-grip:focus-visible{outline:3px solid var(--sp-ring);outline-offset:-3px;box-shadow:0 0 0 3px #fff inset}
.sp-combination-turn-flash{position:absolute;inset:16px;border-radius:50%;pointer-events:none;border:3px solid var(--sp-tone);opacity:0}
.sp-combination-turn[data-open] .sp-combination-turn-case{scale:1.07;box-shadow:0 22px 36px rgb(0 0 0/.38)}
.sp-combination-turn[data-open] .sp-combination-turn-mark{translate:0 -10px}
.sp-combination-turn[data-open] .sp-combination-turn-gap{opacity:0;scale:1.02}
.sp-combination-turn[data-open] .sp-combination-turn-tick{opacity:0;transition:opacity 500ms 300ms}
.sp-combination-turn[data-open] .sp-combination-turn-flash{animation:sp-combination-turn-flash 800ms 120ms var(--sp-out)}
.sp-combination-turn-say{min-height:40px;display:flex;align-items:center;justify-content:center;gap:12px;margin:0;font-size:14px}
.sp-combination-turn-again{min-height:40px;padding:0 14px;border-radius:10px;border:1.5px solid var(--sp-edge);font-weight:600;transition:scale var(--sp-press)}
.sp-combination-turn-again:active{scale:.95}
@keyframes sp-combination-turn-flash{from{opacity:1;scale:1}to{opacity:0;scale:1.25}}
@media (prefers-reduced-motion:reduce){.sp-combination-turn-case,.sp-combination-turn-ring,.sp-combination-turn-mark{transition:none}.sp-combination-turn[data-open] .sp-combination-turn-flash{animation:none}}
@media (forced-colors:active){.sp-combination-turn-case{border:3px solid CanvasText;forced-color-adjust:none}}
`;

export interface CombinationTurnProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The picture. It should fill a square. */
  children: ReactNode;
  /** What the picture shows. */
  label: string;
  /** Names of the three rings, from the outside in. */
  rings?: readonly [string, string, string];
  /** What to do, said under the dial. */
  hint?: string;
  /** Said when every ring is in line. */
  done?: string;
  /** Called when the last ring clicks into place. */
  onUnlock?: () => void;
}

/** A round picture cut into rings that sit out of line. Turn each until it clicks, and the last one opens it like a lock. */
export function CombinationTurn({ children, label, rings = ['Outer ring', 'Middle ring', 'Centre'], hint = 'Turn the rings until the picture lines up.', done = 'Open.', onUnlock, className, ...props }: CombinationTurnProps) {
  const [turns, setTurns] = useState<readonly number[]>(START);
  const drag = useRef<{ ring: number; from: number; turn: number; moved: boolean } | null>(null);
  const open = turns.every((turn) => away(turn) === 0);

  const set = (ring: number, value: number): void => {
    if (open || turns[ring] === value) return;
    const next = turns.map((turn, index) => (index === ring ? value : turn));
    setTurns(next);
    if (next.every((turn) => away(turn) === 0)) onUnlock?.();
  };
  /** The angle in clicks, and how far out from the middle in percent of the radius. */
  const read = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLDivElement>): [number, number] => {
    const box = currentTarget.getBoundingClientRect();
    const x = clientX - box.left - box.width / 2;
    const y = clientY - box.top - box.height / 2;
    return [(Math.atan2(y, x) / (Math.PI * 2)) * DETENTS, (Math.hypot(x, y) / (box.width / 2)) * 100];
  };
  const press = (event: PointerEvent<HTMLDivElement>): void => {
    const [angle, reach] = read(event);
    const ring = RINGS.findIndex(([outer, inner]) => reach <= outer && reach >= inner);
    if (ring < 0 || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { ring, from: angle, turn: turns[ring]!, moved: false };
  };
  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const held = drag.current;
    if (!held) return;
    let by = read(event)[0] - held.from;
    by -= Math.round(by / DETENTS) * DETENTS;
    if (Math.abs(by) > 0.25) held.moved = true;
    if (held.moved) set(held.ring, held.turn + Math.round(by));
  };
  // A tap without a drag turns one click, so nothing here needs dragging.
  const release = (): void => {
    const held = drag.current;
    drag.current = null;
    if (held && !held.moved) set(held.ring, held.turn + 1);
  };
  const key = (ring: number) => (event: KeyboardEvent): void => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    set(ring, turns[ring]! + by);
  };

  return (
    <>
      <Style name="combination-turn">{css}</Style>
      <div {...props} className={classes('sp sp-combination-turn', className)} data-open={open || undefined}>
        <div className="sp-combination-turn-case" dir="ltr">
          <span className="sp-combination-turn-mark" />
          <div className="sp-combination-turn-dial" role="group" aria-label={label} onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={() => (drag.current = null)}>
            {RINGS.map((ring, index) => (
              <div key={ring[0]} className="sp-combination-turn-ring" style={{ maskImage: annulus(ring), rotate: `${turns[index]! * (360 / DETENTS)}deg` }} aria-hidden="true" inert>
                {children}
                <span className="sp-combination-turn-tick" style={{ top: `calc(${(100 - ring[0]) / 2}% + 6px)` }} />
              </div>
            ))}
            {RINGS.map((ring, index) => (
              <div key={ring[0]}>
                {index > 0 && <span className="sp-combination-turn-gap" style={{ inset: `calc(${(100 - ring[0]) / 2}% - 1.5px)` }} />}
                <span
                  className="sp-combination-turn-grip"
                  style={{ inset: `${(100 - ring[0]) / 2}%` }}
                  role="slider"
                  tabIndex={open ? -1 : 0}
                  aria-label={rings[index]}
                  aria-valuemin={0}
                  aria-valuemax={DETENTS - 1}
                  aria-valuenow={away(turns[index]!)}
                  aria-valuetext={away(turns[index]!) === 0 ? 'In line' : `${away(turns[index]!)} of ${DETENTS} out`}
                  onKeyDown={key(index)}
                />
              </div>
            ))}
          </div>
          <span className="sp-combination-turn-flash" />
        </div>
        <p className="sp-combination-turn-say">
          <span role="status">{open ? done : hint}</span>
          {open && (
            <button type="button" className="sp-combination-turn-again" autoFocus onClick={() => setTurns(turns.map((turn, index) => turn + START[index]!))}>
              Scramble
            </button>
          )}
        </p>
      </div>
    </>
  );
}
