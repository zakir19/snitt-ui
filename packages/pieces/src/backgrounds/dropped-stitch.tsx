'use client';

import { useEffect, useEffectEvent, useRef, type ComponentProps, type MouseEvent } from 'react';
import { useSeen } from '../kit/live.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const COLS = 12;
const ROWS = 14;
const W = 28;
const H = 22;
/** Milliseconds between two loops letting go, and between two being picked up. */
const DROP = 80;
const CLIMB = 150;

const css = `
.sp-dropped-stitch{position:relative;width:100%;height:100%;overflow:clip;background:color-mix(in oklab,var(--sp-tone) 45%,#05070f)}
.sp-dropped-stitch button{display:block;width:100%;height:100%}
.sp-dropped-stitch button:focus-visible{outline-offset:-4px;outline-color:#fff}
.sp-dropped-stitch svg{width:100%;height:100%}
.sp-dropped-stitch-loop,.sp-dropped-stitch-rung{fill:none;stroke-linecap:round}
.sp-dropped-stitch-loop{transform-box:fill-box;transform-origin:50% 100%}
.sp-dropped-stitch-rung{opacity:0}
.sp-dropped-stitch-hook{opacity:0}
`;

/** A knit stitch: two legs that meet at the bottom, with a twist of light along each. */
const LEGS = 'M5 2C3.5 10 8 17 12 22M23 2C24.5 10 20 17 16 22';
const PLY = 'M5 5C5.5 11 8 15 10.5 19M23 5C22.5 11 20 15 17.5 19';
const SHADES = [0, 7, 3, 10, 5];

export interface DroppedStitchProps extends ComponentProps<'div'> {
  /** The colour of the wool. Any CSS colour. */
  color?: string;
  /** Name of the surface for keyboard and screen reader users. */
  label?: string;
}

/**
 * Knitting. Click a loop and its column runs down into bare ladder rungs, then
 * a hook climbs back up and knits it whole again.
 */
export function DroppedStitch({ color = 'var(--sp-tone)', label = 'Drop a stitch', className, children, ...props }: DroppedStitchProps) {
  const root = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  /** Columns that are open. Each can be dropped again once it is knitted whole. */
  const busy = useRef(new Set<number>());
  const seen = useSeen(root);

  const unravel = (col: number, from: number): void => {
    if (busy.current.has(col)) return;
    const count = ROWS - from;
    const caught = count * DROP + 500;
    const total = caught + count * CLIMB + 500;
    const at = (ms: number): number => Math.min(1, ms / total);
    const timing = { duration: total, easing: 'linear' };

    root.current?.querySelectorAll<SVGElement>(`[data-col="${col}"]`).forEach((stitch) => {
      const row = Number(stitch.getAttribute('data-row'));
      if (row < from) return;
      const let_go = (row - from) * DROP;
      const knit = caught + (ROWS - 1 - row) * CLIMB;
      const [loop, rung] = stitch.firstElementChild!.children;
      animate(
        loop,
        {
          scale: ['1 1', '1 1', '1.25 0.08', '1.25 0.08', '0.6 0.3', '0.9 1.2', '1 1', '1 1'],
          opacity: [1, 1, 0, 0, 0.6, 1, 1, 1],
          offset: [0, at(let_go), at(let_go + 130), at(knit), at(knit + 30), at(knit + 130), at(knit + 260), 1],
        },
        timing,
      );
      animate(
        rung,
        {
          opacity: [0, 0, 1, 1, 0, 0],
          scale: ['0.4 1', '0.4 1', '1 1', '1 1', '1 1', '1 1'],
          offset: [0, at(let_go + 60), at(let_go + 220), at(knit), at(knit + 80), 1],
        },
        timing,
      );
    });
    // The neighbours lose their support and draw apart while the ladder is open.
    for (const side of [-1, 1]) {
      root.current?.querySelectorAll(`[data-col="${col + side}"]`).forEach((stitch) => {
        const row = Number(stitch.getAttribute('data-row'));
        if (row < from) return;
        const knit = caught + (ROWS - 1 - row) * CLIMB;
        animate(stitch, { translate: ['0 0', '0 0', `${side * 3}px 0`, `${side * 3}px 0`, '0 0', '0 0'], offset: [0, at((row - from) * DROP), at((row - from) * DROP + 250), at(knit), at(knit + 220), 1] }, timing);
      });
    }
    // The hook waits below, then dips and pulls through one row at a time.
    const x = col * W + 14;
    const hook = root.current?.querySelector(`[data-hook="${col}"]`);
    const frames: string[] = [`${x}px ${ROWS * H + 70}px`, `${x}px ${ROWS * H + 70}px`];
    const offsets = [0, at(caught - 350)];
    for (let row = ROWS - 1; row >= from; row--) {
      const knit = caught + (ROWS - 1 - row) * CLIMB;
      frames.push(`${x}px ${row * H + 8}px`, `${x}px ${row * H + 22}px`);
      offsets.push(at(knit), at(knit + CLIMB * 0.6));
    }
    frames.push(`${x}px ${ROWS * H + 90}px`);
    offsets.push(1);
    const climb = animate(hook, { translate: frames, opacity: frames.map(() => 1), offset: offsets }, timing);
    if (!climb) return;
    busy.current.add(col);
    climb.onfinish = () => busy.current.delete(col);
  };

  // One stitch lets go by itself, so nobody has to guess that they can.
  const show = useEffectEvent(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) unravel(COLS - 4, 3);
  });
  useEffect(() => {
    if (!seen) return;
    const wait = setTimeout(show, 700);
    return () => clearTimeout(wait);
  }, [seen]);

  const drop = (event: MouseEvent<HTMLButtonElement>): void => {
    const hit = (event.target as Element).closest('[data-col]');
    // The keyboard has no place to aim at, so it takes the columns near the middle in turn.
    if (hit) unravel(Number(hit.getAttribute('data-col')), Number(hit.getAttribute('data-row')));
    else unravel([5, 7, 4, 6][turn.current++ % 4]!, 3);
  };

  return (
    <>
      <Style name="dropped-stitch">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-dropped-stitch', className)}>
        <button type="button" aria-label={label} onClick={drop}>
          <svg viewBox={`0 0 ${COLS * W} ${(ROWS - 1) * H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            {Array.from({ length: ROWS * COLS }, (_, index) => {
              const row = ROWS - 1 - Math.floor(index / COLS);
              const col = index % COLS;
              const wool = `color-mix(in oklab,${color},#fff ${SHADES[(col * 3 + row * 7) % SHADES.length]}%)`;
              return (
                <g key={index} data-col={col} data-row={row}>
                  <g transform={`translate(${col * W} ${row * H - 3})`}>
                    <g className="sp-dropped-stitch-loop">
                      <path className="sp-dropped-stitch-loop" d={LEGS} stroke="#05070f" strokeOpacity=".4" strokeWidth="12.5" />
                      <path className="sp-dropped-stitch-loop" d={LEGS} style={{ stroke: wool }} strokeWidth="10" />
                      <path className="sp-dropped-stitch-loop" d={PLY} stroke="#fff" strokeOpacity=".28" strokeWidth="2.5" />
                      {/* A wide target that cannot be seen, so a finger does not fall between the legs. */}
                      <rect width={W} height={H} fill="transparent" />
                    </g>
                    <path className="sp-dropped-stitch-rung" d="M0 12Q14 20 28 12" style={{ stroke: `color-mix(in oklab,${color},#fff 35%)`, transformBox: 'fill-box', transformOrigin: 'center' }} strokeWidth="5.5" />
                  </g>
                </g>
              );
            })}
            {Array.from({ length: COLS }, (_, col) => (
              <g key={col} data-hook={col} className="sp-dropped-stitch-hook">
                <path d="M0 4C-7 2 -6 -9 1 -8C6 -7 6 -1 3 0M1 -8C-4 -6 0 4 0 12V74" fill="none" stroke="#f3d9a4" strokeWidth="5" strokeLinecap="round" />
                <path d="M0 40V92" stroke="#c98a3c" strokeWidth="11" strokeLinecap="round" />
              </g>
            ))}
          </svg>
        </button>
        {children}
      </div>
    </>
  );
}
