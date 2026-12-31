'use client';

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const ROW = 58;
const PULL = 210;

const css = `
.sp-overtaking-lane-sort{position:relative;width:min(100%,400px)}
.sp-overtaking-lane-sort::after{content:'';position:absolute;inset-block:0;inset-inline-start:calc(50% - 1px);width:2px;background:repeating-linear-gradient(var(--sp-edge) 0 12px,transparent 12px 22px);opacity:.55}
.sp-overtaking-lane-sort-row{position:relative;z-index:1;width:calc(50% - 8px);height:${ROW}px;padding-block:3px}
.sp-overtaking-lane-sort-row[data-passing]{z-index:2}
.sp-overtaking-lane-sort-card{display:grid;align-content:center;height:100%;padding:0 12px;border:1.5px solid var(--sp-line);border-radius:10px;background:var(--sp-card);font-size:14px;line-height:1.3;white-space:nowrap;overflow:clip;transition:border-color 200ms,box-shadow 200ms}
.sp-overtaking-lane-sort-row[data-passing] .sp-overtaking-lane-sort-card{border-color:var(--sp-tone);box-shadow:0 8px 18px -8px color-mix(in oklab,#000 45%,transparent)}
.sp-overtaking-lane-sort-lamp{position:absolute;bottom:7px;inset-inline-end:8px;width:8px;height:8px;border-radius:50%;background:var(--sp-tone);opacity:0}
.sp-overtaking-lane-sort-row[data-passing] .sp-overtaking-lane-sort-lamp{animation:sp-overtaking-lane-sort-blink 360ms steps(1) infinite}
@keyframes sp-overtaking-lane-sort-blink{0%{opacity:1}55%{opacity:.15}}
@media (prefers-reduced-motion:reduce){.sp-overtaking-lane-sort-lamp{animation:none!important}}
`;

export interface OvertakingLaneSortProps extends Omit<ComponentProps<'ol'>, 'children'> {
  /** The rows in their order now. Change the order and they drive to it. */
  items: readonly { id: string; content: ReactNode }[];
}

interface Point {
  at: number;
  x: number;
  y: number;
}

/**
 * Plans the drive: one row at a time moves up, through the empty lane, while the
 * rows it passes drop back a place in their own lane. So nothing meets anything.
 */
function plan(from: readonly string[], to: readonly string[], lane: number, start: Map<string, number>) {
  const paths = new Map<string, Point[]>(to.map((id) => [id, [{ at: 0, x: 0, y: start.get(id) ?? 0 }]]));
  const passing = new Map<string, [number, number]>();
  const go = (id: string, begin: number, end: number, x: number, y: number) => {
    const path = paths.get(id)!;
    const last = path.at(-1)!;
    if (begin > last.at) path.push({ ...last, at: begin });
    path.push({ at: end, x, y });
  };
  const order = [...from];
  let time = 0;
  to.forEach((id, target) => {
    const now = order.indexOf(id);
    if (now === target) return;
    const drive = 220 + 70 * (now - target);
    go(id, time, time + PULL, lane, now * ROW);
    go(id, time + PULL, time + PULL + drive, lane, target * ROW);
    go(id, time + PULL + drive, time + PULL * 2 + drive, 0, target * ROW);
    passing.set(id, [time, time + PULL * 2 + drive]);
    for (let place = target; place < now; place += 1) go(order[place]!, time + PULL, time + PULL + drive, 0, (place + 1) * ROW);
    order.splice(now, 1);
    order.splice(target, 0, id);
    time += PULL + drive;
  });
  return { paths, passing, total: time + PULL };
}

/** A list that sorts like traffic: every row that moves up pulls out, passes the others and pulls back in. */
export function OvertakingLaneSort({ items, className, ...props }: OvertakingLaneSortProps) {
  const list = useRef<HTMLOListElement>(null);
  const before = useRef<readonly string[]>(items.map(({ id }) => id));
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useLayoutEffect(() => {
    const from = before.current;
    const to = items.map(({ id }) => id);
    before.current = to;
    const root = list.current;
    if (!root || from.join() === to.join() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rows = new Map([...root.children].map((row) => [(row as HTMLElement).dataset.id ?? '', row as HTMLElement]));
    timers.current.forEach(clearTimeout);
    // Where each row is on screen now, also when the last drive was not over.
    const start = new Map<string, number>();
    rows.forEach((row, id) => {
      const moved = Number.parseFloat(getComputedStyle(row).translate.split(' ')[1] ?? '0') || 0;
      start.set(id, Math.max(0, from.indexOf(id)) * ROW + moved);
      row.getAnimations().forEach((animation) => animation.cancel());
      delete row.dataset.passing;
    });
    const way = getComputedStyle(root).direction === 'rtl' ? -1 : 1;
    const lane = ((rows.get(to[0]!)?.offsetWidth ?? 150) + 16) * way;
    const { paths, passing, total } = plan(from, to, lane, start);
    paths.forEach((path, id) => {
      const row = rows.get(id)!;
      const own = to.indexOf(id) * ROW;
      const last = path.at(-1)!;
      const frames = [...path, { ...last, at: total }].map(({ at, x, y }) => ({ offset: at / total, translate: `${x}px ${y - own}px`, easing: 'cubic-bezier(.55,0,.3,1)' }));
      row.animate(frames, { duration: total });
    });
    passing.forEach(([begin, end], id) => {
      const row = rows.get(id)!;
      // A turn of the wheel on the way out and on the way back.
      const lean = (deg: number, delay: number) => row.firstElementChild?.animate({ rotate: ['0deg', `${deg * way}deg`, '0deg'] }, { duration: PULL * 1.3, delay, easing: 'ease-in-out' });
      lean(-6, begin);
      lean(6, end - PULL * 1.2);
      timers.current.push(
        setTimeout(() => (row.dataset.passing = ''), begin),
        setTimeout(() => delete row.dataset.passing, end),
      );
    });
  }, [items]);

  return (
    <>
      <Style name="overtaking-lane-sort">{css}</Style>
      <ol {...props} ref={list} className={classes('sp sp-overtaking-lane-sort', className)}>
        {items.map(({ id, content }) => (
          <li key={id} data-id={id} className="sp-overtaking-lane-sort-row">
            <div className="sp-overtaking-lane-sort-card">
              {content}
              <span className="sp-overtaking-lane-sort-lamp" aria-hidden="true" />
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
