'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useFrame, useReducedMotion, type Frame } from '../kit/live.ts';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const HEAD = 64;
const ROW = 48;
const WIDE = 80;
/** Seconds: when the next bubble sets off, how long it travels, how long the wall stands, how fast it bursts. */
// One at a time: a bubble is gone into the total before the next one arrives.
const [EACH, TRAVEL, WALL, BURST] = [0.46, 0.34, 0.3, 0.12];

const css = `
.sp-bubble-merge{position:relative;width:min(100%,320px);border-radius:16px;background:var(--sp-card);padding-block-end:8px}
.sp-bubble-merge-head{display:flex;align-items:center;gap:12px;width:100%;height:${HEAD}px;padding-inline:18px;font-weight:700;font-size:17px;text-align:start;border-radius:16px}
.sp-bubble-merge-head svg{flex:none;transition:rotate var(--sp-move)}
.sp-bubble-merge-head[aria-expanded=false] svg{rotate:-90deg}
[dir=rtl] .sp-bubble-merge-head[aria-expanded=false] svg{rotate:90deg}
.sp-bubble-merge-fold{display:grid;grid-template-rows:1fr;transition:grid-template-rows var(--sp-settle),visibility 0s}
.sp-bubble-merge-fold[data-shut]{grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows var(--sp-settle) 1.15s,visibility 0s 1.6s}
.sp-bubble-merge-fold ul{overflow:clip;min-height:0}
.sp-bubble-merge-fold li{display:flex;align-items:center;height:${ROW}px;padding-inline:48px ${WIDE}px;border-block-start:1px solid var(--sp-line);white-space:nowrap}
.sp-bubble-merge-sky{position:absolute;top:0;inset-inline-end:0;width:${WIDE}px;overflow:visible;pointer-events:none}
.sp-bubble-merge-film{fill:var(--sp-tone-soft);stroke:var(--sp-tone);stroke-width:1.75;stroke-linejoin:round}
.sp-bubble-merge-wall{fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round}
.sp-bubble-merge-glint{fill:none;stroke:var(--sp-card);stroke-width:2;stroke-linecap:round}
.sp-bubble-merge-sky text{fill:var(--sp-ink);font-size:14px;font-weight:700;text-anchor:middle;dominant-baseline:central;font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.sp-bubble-merge-fold,.sp-bubble-merge-fold[data-shut],.sp-bubble-merge-head svg{transition:none}}
@media (forced-colors:active){.sp-bubble-merge-film,.sp-bubble-merge-wall{fill:Canvas;stroke:CanvasText}.sp-bubble-merge-sky text{fill:CanvasText}}
`;

interface Bubble {
  x: number;
  y: number;
  r: number;
}

const circle = ({ x, y, r }: Bubble): string => (r < 0.5 ? '' : `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`);
const shine = ({ x, y, r }: Bubble): string => (r < 6 ? '' : `M${x - r + 4.5} ${y - 1}A${r - 4.5} ${r - 4.5} 0 0 1 ${x - 1} ${y - r + 4.5}`);

/** Two bubbles that touch: what is left of each circle, and the one wall between them, bulging into the larger. */
function join(a: Bubble, b: Bubble): { film: string; wall: string } {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = Math.hypot(dx, dy);
  if (d >= a.r + b.r - 0.5) return { film: circle(a) + circle(b), wall: '' };
  if (d <= Math.abs(a.r - b.r) + 1) return { film: circle(a.r > b.r ? a : b), wall: '' };
  const along = (a.r * a.r - b.r * b.r + d * d) / (2 * d);
  const across = Math.sqrt(Math.max(0, a.r * a.r - along * along));
  const [ux, uy] = [dx / d, dy / d];
  const p = `${a.x + ux * along - uy * across} ${a.y + uy * along + ux * across}`;
  const q = `${a.x + ux * along + uy * across} ${a.y + uy * along - ux * across}`;
  const bulge = across * 0.22 * (a.r > b.r ? -1 : 1);
  return {
    film: `M${p}A${a.r} ${a.r} 0 ${along > 0 ? 1 : 0} 1 ${q}A${b.r} ${b.r} 0 ${d - along > 0 ? 1 : 0} 1 ${p}Z`,
    wall: `M${p}Q${a.x + ux * (along + bulge)} ${a.y + uy * (along + bulge)} ${q}`,
  };
}

const clamp = (n: number): number => Math.min(1, Math.max(0, n));
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Everything in the sky at a given second of closing. */
function scene(time: number, own: number, counts: readonly number[]): { film: string; wall: string; glint: string; texts: { x: number; y: number; n: number; seen: number }[] } {
  const all = counts.reduce((sum, n) => sum + n, own);
  const size = (n: number): number => (n ? 13 + 11 * Math.sqrt(n / all) : 0);
  let total = own;
  let grown = size(own);
  const flying: Bubble[] = [];
  const texts: { x: number; y: number; n: number; seen: number }[] = [];
  const main = { x: WIDE / 2, y: HEAD / 2, r: grown };
  counts.forEach((n, index) => {
    const t = time - index * EACH;
    const r = size(n);
    const burst = clamp((t - TRAVEL - WALL) / BURST);
    const after = size(total + n);
    main.r = grown + (after - grown) * smooth(burst);
    if (t >= TRAVEL + WALL + BURST - 1e-6) {
      total += n;
      grown = after;
      return;
    }
    const go = smooth(clamp(t / TRAVEL));
    const press = smooth(clamp((t - TRAVEL) / WALL));
    const from = HEAD + ROW * index + ROW / 2;
    // Touching, then pushed together until the wall between them is flat, then gone into the total.
    const rest = Math.max(main.r + r - 1, 0);
    const apart = rest * (1 - 0.3 * press) * (1 - smooth(burst));
    const to = HEAD / 2 + apart;
    const sway = Math.sin(go * Math.PI) * (index % 2 ? -14 : 14) + Math.sin(go * Math.PI * 3) * 3;
    const breathe = go > 0 && go < 1 ? 1 + Math.sin(go * Math.PI * 4) * 0.06 : 1;
    flying.push({ x: WIDE / 2 + sway, y: from + (to - from) * go, r: r * breathe * (1 - burst * 0.5) });
    texts.push({ x: WIDE / 2 + sway, y: from + (to - from) * go + press * 3, n, seen: 1 - clamp(burst * 3) });
  });
  let film = '';
  let wall = '';
  let glint = shine(main);
  let joined = false;
  for (const bubble of flying) {
    const touching = !joined && main.r > 0 && Math.hypot(bubble.x - main.x, bubble.y - main.y) < main.r + bubble.r;
    if (touching) {
      const pair = join(main, bubble);
      film += pair.film;
      wall += pair.wall;
      joined = true;
    } else film += circle(bubble);
    glint += shine(bubble);
  }
  if (!joined) film += circle(main);
  if (total) texts.push({ x: main.x, y: main.y, n: total, seen: 1 });
  return { film, wall, glint, texts };
}

export interface BubbleMergeProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Name of the folder. */
  name: string;
  /** What is inside, with how many unread each has. */
  items: readonly { name: string; unread: number }[];
  /** Unread messages that lie in the folder itself. */
  own?: number;
  /** Whether it starts open. */
  defaultOpen?: boolean;
}

/** Close a folder and the unread badges inside drift up like soap bubbles, share a flat wall for a moment and become one with the total. */
export function BubbleMerge({ name, items, own = 1, defaultOpen = true, className, ...props }: BubbleMergeProps) {
  const [open, setOpen] = useState(defaultOpen);
  const counts = items.map((item) => item.unread);
  const end = (counts.length - 1) * EACH + TRAVEL + WALL + BURST;
  const clock = useRef(defaultOpen ? 0 : end);
  const [time, setTime] = useState(defaultOpen ? 0 : end);
  const root = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const total = counts.reduce((sum, n) => sum + n, own);

  const wake = useFrame(
    root,
    ({ delta, still }: Frame) => {
      const goal = open ? 0 : end;
      // Parting is leaving, so it is quicker than coming together.
      const next = still ? goal : open ? Math.max(goal, clock.current - delta * 2) : Math.min(goal, clock.current + delta);
      if (next !== clock.current) setTime((clock.current = next));
      return next !== goal;
    },
  );
  const toggle = (): void => {
    setOpen(!open);
    if (calm) setTime((clock.current = open ? end : 0));
  };

  useEffect(() => wake(), [wake, open]);

  const sky = scene(time, own, counts);
  return (
    <>
      <Style name="bubble-merge">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-bubble-merge', className)} style={vars({ '--n': counts.length })}>
        <button type="button" className="sp-bubble-merge-head" aria-expanded={open} onClick={toggle}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {name}
          <span className="sp-sr">{`, ${open ? own : total} unread`}</span>
        </button>
        <div className="sp-bubble-merge-fold" data-shut={open ? undefined : ''}>
          <ul>
            {items.map((item) => (
              <li key={item.name}>
                {item.name}
                <span className="sp-sr">{`, ${item.unread} unread`}</span>
              </li>
            ))}
          </ul>
        </div>
        <svg className="sp-bubble-merge-sky" height={HEAD + ROW * counts.length} aria-hidden="true">
          <path className="sp-bubble-merge-film" d={sky.film} />
          <path className="sp-bubble-merge-wall" d={sky.wall} />
          <path className="sp-bubble-merge-glint" d={sky.glint} />
          {sky.texts.map((text, index) => (
            <text key={index} x={text.x} y={text.y} opacity={text.seen}>
              {text.n}
            </text>
          ))}
        </svg>
      </div>
    </>
  );
}
