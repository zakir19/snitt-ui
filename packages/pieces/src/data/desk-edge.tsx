'use client';

import { useState, type ComponentProps } from 'react';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a desk seen from the side, with one edge to fall off
const css = `
.sp-desk-edge{display:grid;justify-items:center;gap:10px;width:min(100%,320px);color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-desk-edge-scene{position:relative;width:272px;height:250px;direction:ltr}
.sp-desk-edge-top{position:absolute;left:36px;right:0;top:146px;height:10px;border-radius:3px;background:var(--sp-ink)}
.sp-desk-edge-leg{position:absolute;top:156px;bottom:2px;width:8px;background:var(--sp-ink)}
.sp-desk-edge-floor{position:absolute;inset-inline:0;bottom:0;height:2px;background:var(--sp-edge)}
.sp-desk-edge-item{position:absolute;left:0;top:0;width:var(--w);height:112px;display:flex;align-items:center;justify-content:center;border-radius:5px;background:var(--sp-card);border:1.5px solid var(--sp-ink);font-size:12px;font-weight:650;line-height:1.1;translate:var(--x) 34px;transition:translate var(--sp-move) var(--delay),opacity 250ms}
.sp-desk-edge-item::before{content:'';position:absolute;inset:6px 4px auto;height:5px;border-radius:2px;background:var(--sp-tone)}
.sp-desk-edge-item>span{writing-mode:vertical-rl;white-space:nowrap;padding-top:8px;max-height:104px;overflow:hidden;text-overflow:ellipsis}
.sp-desk-edge-item[data-fallen]>span{padding-top:0}
.sp-desk-edge-item[data-new]{animation:sp-desk-edge-land var(--sp-loose) 160ms both}
.sp-desk-edge-item[data-fallen]{translate:var(--x) var(--y);rotate:-90deg;background:var(--sp-soft);border-style:dashed;border-color:var(--sp-edge);color:var(--sp-quiet);transition:translate var(--sp-move);animation:sp-desk-edge-tip 900ms var(--delay) both,sp-desk-edge-fade 220ms calc(var(--delay) + 800ms) both}
.sp-desk-edge-item[data-fallen]::before{display:none}
.sp-desk-edge-item[data-gone]{opacity:0}
.sp-desk-edge-say{margin:0;font-size:13px;line-height:1.5;text-align:center;color:var(--sp-quiet);min-height:3em}
.sp-desk-edge-say strong{display:block;color:var(--sp-ink);font-size:14px}
.sp-desk-edge button{min-height:40px;padding:0 18px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-desk-edge button:active{scale:.96}
@keyframes sp-desk-edge-land{from{opacity:0;translate:var(--x) -14px;rotate:4deg}}
/* Pushed to the edge, teetering there, then down. */
@keyframes sp-desk-edge-tip{0%{translate:var(--from) 34px;rotate:0deg;animation-timing-function:cubic-bezier(.3,0,.3,1)}34%{translate:10px 34px;rotate:-9deg;animation-timing-function:ease-in-out}50%{translate:12px 34px;rotate:-4deg;animation-timing-function:cubic-bezier(.6,0,1,.6)}78%{translate:-2px 112px;rotate:-66deg;animation-timing-function:cubic-bezier(.4,.2,.6,1)}92%{rotate:-94deg}}
@keyframes sp-desk-edge-fade{from{border-style:solid;background:var(--sp-card);border-color:var(--sp-ink);color:var(--sp-ink)}}
@media (prefers-reduced-motion:reduce){.sp-desk-edge .sp-desk-edge-item,.sp-desk-edge .sp-desk-edge-item[data-fallen]{transition:opacity 200ms;animation:none}}
@media (forced-colors:active){.sp-desk-edge-top,.sp-desk-edge-leg{background:CanvasText}}
`;

export interface DeskEdgeItem {
  /** What was put in front of the model. */
  name: string;
  /** How much room it takes, in thousands of tokens. */
  size: number;
}

export interface DeskEdgeProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What is on the desk and what comes next, oldest first. */
  items: readonly DeskEdgeItem[];
  /** How many of them are there to begin with. */
  start?: number;
  /** Room in the context window, in thousands of tokens. */
  capacity?: number;
  /** Who is reading. */
  model?: string;
  /** Called with the names that have fallen off. */
  onFall?: (names: string[]) => void;
}

const EDGE = 36;
const RIGHT = 271;
/** How thick something is once it lies on the floor. */
const FLAT = 25;
const GAP = 2;

/** Where everything stands when the first `count` items have arrived: the newest at the near end, the rest pushed towards the edge. */
function lay(items: readonly DeskEdgeItem[], count: number, capacity: number) {
  const scale = (RIGHT - EDGE - 2) / capacity;
  let used = 0;
  let x = RIGHT;
  let fallen = 0;
  const laid = items
    .slice(0, count)
    .toReversed()
    .map((item) => {
      const width = Math.max(24, Math.round(item.size * scale));
      used += item.size;
      // Once one thing no longer fits, nothing older does either.
      if (!fallen && used <= capacity) {
        x -= width + GAP;
        return { ...item, width, x: x + GAP, y: 34, fallen: 0 };
      }
      fallen += 1;
      return { ...item, width: FLAT - 1, x: 0, y: 0, fallen };
    });
  // Under the desk they lie in the order they fell, the oldest at the bottom, and its width is now its height.
  const seen = Math.min(3, fallen);
  return laid.map((item) =>
    item.fallen ? { ...item, x: 108 - item.width / 2, y: 248 - Math.max(0, seen - item.fallen) * FLAT - item.width / 2 - 57 } : item,
  );
}

/** The context window as a desk. Every new file pushes the older ones along, and what goes over the far edge tips off: the model no longer sees it. */
export function DeskEdge({ items, start = 4, capacity = 100, model = 'The assistant', onFall, className, ...props }: DeskEdgeProps) {
  const [count, setCount] = useState(Math.min(start, items.length));
  const next = items[count];
  const laid = lay(items, count, capacity);
  // Where things stood a moment ago, so what falls starts from there.
  const before = lay(items, count - 1, capacity);
  const prior = new Map(before.map((item) => [item.name, item.x + item.width / 2]));
  // When several go at once they go one after another, the oldest first, or they would fall as one heap.
  const falling = laid.filter((item) => item.fallen && !before.some((old) => old.name === item.name && old.fallen)).reverse();
  const onDesk = laid.filter((item) => !item.fallen);
  const lost = laid.filter((item) => item.fallen).map((item) => item.name);
  const used = onDesk.reduce((sum, item) => sum + item.size, 0);

  return (
    <>
      <Style name="desk-edge">{css}</Style>
      <div {...props} className={classes('sp sp-desk-edge', className)}>
        <div className="sp-desk-edge-scene">
          <span className="sp-desk-edge-floor" />
          <span className="sp-desk-edge-top" />
          <span className="sp-desk-edge-leg" style={{ left: 40 }} />
          <span className="sp-desk-edge-leg" style={{ left: 252 }} />
          <ul aria-label="On the desk, newest first">
            {laid.map((item, index) => (
              <li
                key={item.name}
                className="sp-desk-edge-item"
                data-new={(index === 0 && count > start) || undefined}
                data-fallen={item.fallen > 0 || undefined}
                data-gone={item.fallen > 3 || undefined}
                style={vars({ '--w': `${item.width}px`, '--x': `${item.x}px`, '--y': `${item.y}px`, '--from': `${(prior.get(item.name) ?? item.x) - FLAT / 2}px`, '--delay': `${item.fallen ? Math.max(0, falling.indexOf(item)) * 240 : Math.min(index, 6) * 45}ms` })}
              >
                <span aria-hidden="true">{item.name}</span>
                <span className="sp-sr">{`${item.name}, ${item.size}k tokens${item.fallen ? ', out of view' : ''}`}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="sp-desk-edge-say" role="status">
          <strong>{`${formatNumber(used)}k of ${formatNumber(capacity)}k tokens on the desk`}</strong>
          {lost.length ? `${model} can no longer see: ${lost.toReversed().join(', ')}.` : `${model} can see everything.`}
        </p>
        <button
          type="button"
          onClick={() => {
            if (!next) {
              setCount(Math.min(start, items.length));
              return;
            }
            setCount(count + 1);
            const gone = lay(items, count + 1, capacity).filter((item) => item.fallen);
            if (gone.length > lost.length) onFall?.(gone.map((item) => item.name));
          }}
        >
          {next ? `Add ${next.name.toLowerCase()}` : 'Clear the desk'}
        </button>
      </div>
    </>
  );
}
