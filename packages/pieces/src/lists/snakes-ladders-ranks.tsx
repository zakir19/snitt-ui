'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const ROW = 52;
/** Which two places change over, one pair after the other: the lower one climbs. */
const MOVES = [[3, 0], [4, 2], [2, 0], [4, 1], [3, 1]] as const;

const css = `
.sp-snakes-ladders-ranks{position:relative;width:min(100%,360px);padding-inline:34px}
.sp-snakes-ladders-ranks-list{position:relative;height:calc(var(--rows)*${ROW}px)}
.sp-snakes-ladders-ranks-row{position:absolute;inset-inline:0;top:0;height:${ROW}px;padding-block:4px;translate:0 calc(var(--at)*${ROW}px)}
.sp-snakes-ladders-ranks-card{display:flex;align-items:center;gap:12px;height:100%;padding:0 14px;border-radius:10px;background:var(--sp-card);border:1.5px solid var(--sp-line);font-size:14px}
.sp-snakes-ladders-ranks-card b{margin-inline-start:auto;font-variant-numeric:tabular-nums}
.sp-snakes-ladders-ranks-place{position:relative;width:14px;font-weight:800;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
.sp-snakes-ladders-ranks-row[data-way]{z-index:2}
/* The old number stays until the move is over. */
.sp-snakes-ladders-ranks-place[data-was]{animation:sp-snakes-ladders-ranks-new 200ms 1700ms backwards}
.sp-snakes-ladders-ranks-place[data-was]::after{content:attr(data-was);position:absolute;inset:0;color:var(--sp-quiet);opacity:0;animation:sp-snakes-ladders-ranks-old 200ms 1700ms backwards}
@keyframes sp-snakes-ladders-ranks-new{from{color:transparent}}
@keyframes sp-snakes-ladders-ranks-old{from{opacity:1}}
.sp-snakes-ladders-ranks-row[data-way=up] .sp-snakes-ladders-ranks-card{border-color:var(--sp-good);box-shadow:0 10px 18px -10px color-mix(in oklab,#000 50%,transparent)}
.sp-snakes-ladders-ranks-row[data-way=down]{z-index:1}
.sp-snakes-ladders-ranks-row[data-way=down] .sp-snakes-ladders-ranks-card{border-color:var(--sp-bad)}
.sp-snakes-ladders-ranks-gear{position:absolute;top:calc(var(--from)*${ROW}px + ${ROW / 2}px);height:calc(var(--long)*${ROW}px);width:28px;animation:sp-snakes-ladders-ranks-gear 2200ms both;pointer-events:none}
.sp-snakes-ladders-ranks-ladder{inset-inline-start:2px;border-inline:4px solid var(--sp-good);background:repeating-linear-gradient(transparent 0 9px,var(--sp-good) 9px 13px)}
.sp-snakes-ladders-ranks-chute{inset-inline-end:2px;overflow:visible;fill:none;stroke-linecap:round}
[dir=rtl] .sp-snakes-ladders-ranks-chute{scale:-1 1}
.sp-snakes-ladders-ranks-chute path{stroke:var(--sp-bad);stroke-width:13}
.sp-snakes-ladders-ranks-chute path+path{stroke:var(--sp-card);stroke-width:5}
/* A ladder is set up from the foot, a chute is laid from the head. */
@keyframes sp-snakes-ladders-ranks-gear{0%{clip-path:inset(var(--hide-top) -20px var(--hide-bottom));opacity:1}14%,80%{clip-path:inset(-10px -20px);opacity:1}100%{clip-path:inset(-10px -20px);opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-snakes-ladders-ranks-gear{display:none}.sp-snakes-ladders-ranks-place,.sp-snakes-ladders-ranks-place::after{animation:none!important}}
@media (forced-colors:active){.sp-snakes-ladders-ranks-ladder{border-color:CanvasText}}
`;

export interface SnakesLaddersRanksProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The players, best first. */
  items: readonly { name: string; score: number }[];
  /** Seconds between two changes. */
  every?: number;
}

/**
 * A leaderboard played as snakes and ladders: whoever climbs goes up a ladder
 * rung by rung, whoever falls slides down a chute, each as long as the places
 * moved.
 */
export function SnakesLaddersRanks({ items, every = 3, className, style, ...props }: SnakesLaddersRanksProps) {
  const [game, setGame] = useState(() => ({ order: items.map((_, index) => index), turn: 0, up: -1, down: -1, from: 0, to: 0 }));
  const root = useRef<HTMLDivElement>(null);
  const last = useRef(0);

  useFrame(root, ({ time, still }) => {
    if (still || time - last.current < (last.current ? every : 0.6)) return;
    last.current = time;
    setGame(({ order, turn }) => {
      const [deep, high] = MOVES[turn % MOVES.length]!.map((place) => Math.min(place, order.length - 1)) as [number, number];
      const next = [...order];
      [next[deep], next[high]] = [next[high]!, next[deep]!];
      return { order: next, turn: turn + 1, up: order[deep]!, down: order[high]!, from: deep, to: high };
    });
  });

  const long = game.from === game.to ? 0 : game.from - game.to;

  useLayoutEffect(() => {
    if (!long || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = root.current!;
    const way = getComputedStyle(box).direction === 'rtl' ? -1 : 1;
    const climber = box.querySelector<HTMLElement>('[data-way=up]')!;
    const faller = box.querySelector<HTMLElement>('[data-way=down]')!;
    // Up the ladder rung by rung, with a short rest on each.
    const rungs = long * 3;
    const climb: Keyframe[] = [{ translate: `0 ${(game.to + long) * ROW}px`, offset: 0 }];
    for (let step = 0; step <= rungs; step += 1) {
      const translate = `${-20 * way}px ${(game.to + long * (1 - step / rungs)) * ROW}px`;
      climb.push({ translate, offset: 0.14 + (step / rungs) * 0.68 });
      // A rest on the rung before the next step up.
      if (step < rungs) climb.push({ translate, offset: 0.14 + ((step + 0.45) / rungs) * 0.68, easing: 'cubic-bezier(.3,1.6,.6,1)' });
    }
    climb.push({ translate: `0 ${game.to * ROW}px`, offset: 1 });
    climber.animate(climb, { duration: 1700, delay: 160, fill: 'backwards' });
    // Down the chute: slow off the top, faster all the way, a bump at the bottom.
    const slide: Keyframe[] = Array.from({ length: 13 }, (_, step) => {
      const t = step / 12;
      const x = (14 + Math.sin(t * Math.PI * 2) * 14) * Math.min(1, t * 6, (1 - t) * 6);
      return { translate: `${(x * way).toFixed(1)}px ${((game.to + long * t) * ROW).toFixed(1)}px`, rotate: `${(Math.cos(t * Math.PI * 2) * 3 * Math.sin(t * Math.PI) * way).toFixed(2)}deg`, offset: t ** 0.62 * 0.86 };
    });
    slide.push({ translate: `0 ${game.from * ROW + 7}px`, offset: 0.93 }, { translate: `0 ${game.from * ROW}px`, offset: 1 });
    faller.animate(slide, { duration: 1100, delay: 420, fill: 'backwards' });
  }, [game.turn, game.from, game.to, long]);

  const height = long * ROW;
  const curve = `M14 0C34 ${height * 0.3} -6 ${height * 0.7} 14 ${height}`;
  return (
    <>
      <Style name="snakes-ladders-ranks">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-snakes-ladders-ranks', className)} style={{ ...vars({ '--rows': items.length }), ...style }}>
        <ol className="sp-snakes-ladders-ranks-list">
          {items.map(({ name, score }, index) => {
            const place = game.order.indexOf(index);
            return (
              <li key={name} className="sp-snakes-ladders-ranks-row" data-way={game.up === index ? 'up' : game.down === index ? 'down' : undefined} style={vars({ '--at': place })} aria-posinset={place + 1} aria-setsize={items.length}>
                <div className="sp-snakes-ladders-ranks-card">
                  <span key={game.up === index || game.down === index ? game.turn : 'still'} className="sp-snakes-ladders-ranks-place" data-was={game.up === index ? game.from + 1 : game.down === index ? game.to + 1 : undefined}>
                    {place + 1}
                  </span>
                  <span>{name}</span>
                  <b>{score}</b>
                </div>
              </li>
            );
          })}
          {long > 0 && (
            <li key={game.turn} aria-hidden="true">
              <span className="sp-snakes-ladders-ranks-gear sp-snakes-ladders-ranks-ladder" style={{ ...vars({ '--from': game.to, '--long': long, '--hide-top': '100%', '--hide-bottom': '-10px' }), marginInlineStart: -34 }} />
              <svg className="sp-snakes-ladders-ranks-gear sp-snakes-ladders-ranks-chute" viewBox={`0 0 28 ${height}`} style={{ ...vars({ '--from': game.to, '--long': long, '--hide-top': '-10px', '--hide-bottom': '100%' }), marginInlineEnd: -34 }}>
                <path d={curve} />
                <path d={curve} />
              </svg>
            </li>
          )}
        </ol>
      </div>
    </>
  );
}
