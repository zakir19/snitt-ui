'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const ANGLE = '--sp-turntable-swap-a';

// lint-ok: physical - the plate is placed where two tiles were measured
const css = `
@property ${ANGLE}{syntax:'<angle>';inherits:true;initial-value:0deg}
.sp-turntable-swap{position:relative;isolation:isolate;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;width:min(100%,320px);padding:6px}
.sp-turntable-swap .sp-turntable-swap-tile{position:relative;z-index:1;display:grid;place-content:center;gap:2px;aspect-ratio:1;padding:6px;border:1.5px solid var(--sp-edge);border-radius:14px;background:var(--sp-card);text-align:center;font-size:14px;font-weight:700;line-height:1.2;transition:translate var(--sp-pop),scale var(--sp-pop),box-shadow 200ms,background-color 120ms}
.sp-turntable-swap-tile span+span{font-size:12px;font-weight:500;color:var(--sp-quiet)}
.sp-turntable-swap-tile:active{scale:.96}
.sp-turntable-swap .sp-turntable-swap-tile[aria-pressed=true]{translate:0 -5px;border:2.5px solid var(--sp-tone);box-shadow:0 12px 18px -10px color-mix(in oklab,#000 50%,transparent)}
/* Carried round on a circle, without turning over: only the place changes. */
.sp-turntable-swap .sp-turntable-swap-tile[data-carried]{z-index:2;border-color:var(--sp-ink);box-shadow:0 6px 14px -8px color-mix(in oklab,#000 55%,transparent);transition:none;translate:calc(var(--x)*(cos(var(${ANGLE})) - 1) - var(--y)*sin(var(${ANGLE}))) calc(var(--x)*sin(var(${ANGLE})) + var(--y)*(cos(var(${ANGLE})) - 1));animation:sp-turntable-swap-turn 900ms linear(0,.01 8%,.08 18%,.5 50%,.9 76%,1.015 86%,.995 93%,1) 130ms both}
.sp-turntable-swap-plate{position:absolute;z-index:0;left:var(--left);top:var(--top);width:var(--size);height:var(--size);margin:calc(var(--size)/-2);border-radius:50%;border:3px solid var(--sp-ink);background:repeating-conic-gradient(var(--sp-ink) 0 1.2deg,transparent 1.2deg 15deg),var(--sp-soft);pointer-events:none;animation:sp-turntable-swap-plate 1350ms both}
.sp-turntable-swap-plate::before{content:'';position:absolute;inset:11px;border-radius:50%;background:var(--sp-soft);border:1.5px solid var(--sp-edge)}
/* The rails run through the two that ride. */
.sp-turntable-swap-rails{position:absolute;top:50%;inset-inline:0;height:28px;margin-top:-14px;border-block:4px solid var(--sp-ink);background:repeating-linear-gradient(90deg,transparent 0 9px,var(--sp-edge) 9px 13px);rotate:var(--from);animation:sp-turntable-swap-rails 900ms linear(0,.01 8%,.08 18%,.5 50%,.9 76%,1.015 86%,.995 93%,1) 130ms both}
@keyframes sp-turntable-swap-turn{from{${ANGLE}:0deg}to{${ANGLE}:180deg}}
@keyframes sp-turntable-swap-rails{to{rotate:calc(var(--from) + 180deg)}}
@keyframes sp-turntable-swap-plate{0%{scale:.4;opacity:0;animation-timing-function:cubic-bezier(.3,1.5,.5,1)}17%,80%{scale:1;opacity:1;animation-timing-function:ease-in}100%{scale:.6;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-turntable-swap .sp-turntable-swap-tile[data-carried]{animation:sp-turntable-swap-turn 1ms both}.sp-turntable-swap-plate{display:none}.sp-turntable-swap-tile{transition:none!important}}
@media (forced-colors:active){.sp-turntable-swap .sp-turntable-swap-tile[aria-pressed=true]{border-width:5px}}
`;

export interface TurntableSwapProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** What the tiles hold, in reading order. Three in a row. */
  items: readonly { title: string; detail?: string }[];
  /** Called with the titles in their new order. */
  onChange?: (titles: string[]) => void;
}

interface Turn {
  a: number;
  b: number;
  x: number;
  y: number;
  left: number;
  top: number;
  size: number;
  times: number;
  done: boolean;
}

/** Tiles you swap on a locomotive turntable: a round plate slides under two of them and turns half way round. */
export function TurntableSwap({ items, onChange, className, ...props }: TurntableSwapProps) {
  const [order, setOrder] = useState(() => items.map((_, index) => index));
  const [first, setFirst] = useState<number>();
  const [turn, setTurn] = useState<Turn>();
  const root = useRef<HTMLDivElement>(null);
  const turning = turn !== undefined && !turn.done;

  const press = (place: number) => {
    if (turning) return;
    if (first === undefined || first === place) return setFirst(first === place ? undefined : place);
    const tiles = root.current!.querySelectorAll('button');
    const [one, two] = [tiles[first]!, tiles[place]!];
    const x = (one.offsetLeft - two.offsetLeft) / 2;
    const y = (one.offsetTop - two.offsetTop) / 2;
    setFirst(undefined);
    setTurn({ a: first, b: place, x, y, left: two.offsetLeft + two.offsetWidth / 2 + x, top: two.offsetTop + two.offsetHeight / 2 + y, size: 2 * Math.hypot(x, y) + one.offsetWidth * 1.3, times: (turn?.times ?? 0) + 1, done: false });
  };
  const arrive = () => {
    if (!turn || turn.done) return;
    const next = [...order];
    [next[turn.a], next[turn.b]] = [next[turn.b]!, next[turn.a]!];
    setOrder(next);
    setTurn({ ...turn, done: true });
    onChange?.(next.map((index) => items[index]!.title));
  };

  return (
    <>
      <Style name="turntable-swap">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-turntable-swap', className)}>
        {order.map((index, place) => {
          const side = turning && place === turn.a ? 1 : turning && place === turn.b ? -1 : 0;
          return (
            <button
              key={index}
              type="button"
              className="sp-turntable-swap-tile"
              aria-pressed={first === place}
              data-carried={side ? '' : undefined}
              style={side ? vars({ '--x': `${turn!.x * side}px`, '--y': `${turn!.y * side}px` }) : undefined}
              onClick={() => press(place)}
              onAnimationEnd={side === 1 ? arrive : undefined}
            >
              <span>{items[index]!.title}</span>
              {items[index]!.detail && <span>{items[index]!.detail}</span>}
            </button>
          );
        })}
        {turn && (
          <span
            key={turn.times}
            className="sp-turntable-swap-plate"
            aria-hidden="true"
            style={vars({ '--left': `${turn.left}px`, '--top': `${turn.top}px`, '--size': `${Math.round(turn.size)}px`, '--from': `${Math.round((Math.atan2(turn.y, turn.x) * 180) / Math.PI)}deg` })}
          >
            <span className="sp-turntable-swap-rails" />
          </span>
        )}
      </div>
    </>
  );
}
