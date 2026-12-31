'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { hash } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-leaning-shelf';
const [WIDE, BOOKEND, GAP] = [288, 12, 2];


// lint-ok: physical - books stand where they stand, the shelf is not mirrored
const css = `
${me}{display:grid;gap:10px;width:${WIDE}px}
${me}-title{font-weight:600}
${me}-shelf{position:relative;height:262px;direction:ltr;user-select:none}
${me}-board{position:absolute;left:0;right:0;bottom:0;height:8px;border-radius:2px;background:var(--sp-ink)}
${me}-end{position:absolute;left:0;bottom:8px;width:${BOOKEND - GAP}px;height:74px;border-radius:5px 2px 0 0;background:var(--sp-edge)}
${me}-book{position:absolute;left:0;bottom:8px;width:var(--w);height:var(--h);translate:var(--x) var(--lift);transition:translate var(--sp-move) var(--lag);border-radius:4px;touch-action:none;cursor:grab}
${me}-spine{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--sp-ink);border-radius:4px 4px 1px 1px;background:var(--face);color:var(--text);transform-origin:var(--pivot) 100%;rotate:var(--lean);transition:rotate var(--sp-loose) var(--lag)}
${me}-spine::before,${me}-spine::after{content:'';position:absolute;left:0;right:0;height:3px;background:currentColor;opacity:.65}
${me}-spine::before{top:9px}
${me}-spine::after{bottom:9px;box-shadow:0 -6px 0 currentColor}
${me}-spine span{writing-mode:vertical-rl;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;max-height:calc(100% - 44px);text-overflow:ellipsis}
${me}-book[data-held]{z-index:2;cursor:grabbing}
${me}-book[data-dragged]{transition:none}
${me}-hint{font-size:13px;color:var(--sp-quiet)}
@media (prefers-reduced-motion:reduce){${me}-book,${me}-spine{transition:none}}
@media (forced-colors:active){${me}-board,${me}-end{background:CanvasText}${me}-spine{border-color:CanvasText}${me}-book[data-held] ${me}-spine{border-width:4px}}
`;

/** Cloth, leather and card: the covers on this shelf. */
const COVERS = [
  ['var(--sp-ink)', 'var(--sp-paper)'],
  ['var(--sp-card)', 'var(--sp-ink)'],
  ['var(--sp-tone)', 'var(--sp-on-tone)'],
  ['var(--sp-soft)', 'var(--sp-ink)'],
] as const;

export interface LeaningShelfProps extends Omit<ComponentProps<'div'>, 'onChange'> {
  /** Names the shelf. */
  label: string;
  /** The titles, in their order at the start. Each one once. Six or seven fit. */
  items: readonly string[];
  /** Called with the new order. */
  onValueChange?: (items: string[]) => void;
  /** The line under the shelf, and what is read out. `{title}` and `{place}` are filled in. */
  labels?: { hint: string; up: string; moved: string; down: string };
}

interface Held {
  title: string;
  from: number;
  to: number;
  /** How far the pointer has carried it. Keys leave this at zero. */
  x: number;
  y: number;
  start: [number, number] | null;
}

const move = (order: readonly string[], title: string, to: number): string[] => {
  const rest = order.filter((other) => other !== title);
  rest.splice(to, 0, title);
  return rest;
};

/**
 * A list you reorder like books on a shelf. Pull one out and its neighbours
 * lean into the gap. Carry it along and they stand up and part to make room.
 */
export function LeaningShelf({ label, items, onValueChange, labels = { hint: 'Drag a book, or press space and use the arrows.', up: '{title} pulled out. Arrows move it, space puts it back.', moved: '{title} to place {place}', down: '{title} is in place {place}' }, className, ...props }: LeaningShelfProps) {
  const [order, setOrder] = useState(() => [...items]);
  const [held, setHeld] = useState<Held | null>(null);
  const [said, setSaid] = useState('');
  const shelf = useRef<HTMLDivElement>(null);

  const size = (title: string): { w: number; h: number } => {
    const index = items.indexOf(title);
    return { w: Math.round(30 + hash(index, 3) * 16), h: Math.round(128 + hash(index, 11) * 40) };
  };
  const left = (row: readonly string[], index: number): number => row.slice(0, index).reduce((x, title) => x + size(title).w + GAP, BOOKEND);
  const say = (text: string, title: string, place: number): void => setSaid(text.replace('{title}', title).replace('{place}', String(place + 1)));

  const lift = (title: string, start: Held['start']): void => {
    const from = order.indexOf(title);
    setHeld({ title, from, to: from, x: 0, y: 0, start });
    say(labels.up, title, from);
  };

  const drop = (keep: boolean): void => {
    if (!held) return;
    const next = keep ? move(order, held.title, held.to) : order;
    setHeld(null);
    say(labels.down, held.title, next.indexOf(held.title));
    if (next.join('\n') === order.join('\n')) return;
    setOrder(next);
    onValueChange?.(next);
  };

  const carry = (event: PointerEvent): void => {
    if (!held?.start) return;
    const scale = (shelf.current?.getBoundingClientRect().width || WIDE) / WIDE;
    const [x, y] = [(event.clientX - held.start[0]) / scale, (event.clientY - held.start[1]) / scale];
    // Its new place is the number of other books whose middle it has passed.
    const others = order.filter((title) => title !== held.title);
    const middle = left(order, held.from) + x + size(held.title).w / 2;
    let to = 0;
    others.forEach((title, index) => {
      // Those after it still stand one book further along, where they were before it was pulled.
      if (middle > left(others, index) + size(title).w / 2 + (index >= held.from ? size(held.title).w + GAP : 0)) to = index + 1;
    });
    setHeld({ ...held, x, y, to });
  };

  const keys = (event: KeyboardEvent, title: string): void => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (held) drop(true);
      else lift(title, null);
      return;
    }
    if (!held) return;
    if (event.key === 'Escape') drop(false);
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const to = Math.min(order.length - 1, Math.max(0, held.to + by));
    setHeld({ ...held, to });
    say(labels.moved, held.title, to);
  };

  // Still over the place it came from: the gap stays open. Further along: the row parts for it.
  const pulled = held && held.to === held.from;
  const row = held ? move(order, held.title, held.to) : order;

  return (
    <>
      <Style name="leaning-shelf">{css}</Style>
      <div role="group" aria-label={label} {...props} className={classes('sp sp-leaning-shelf', className)}>
        <span className="sp-leaning-shelf-title">{label}</span>
        <div ref={shelf} className="sp-leaning-shelf-shelf">
          <span className="sp-leaning-shelf-end" />
          <span className="sp-leaning-shelf-board" />
          {items.map((title, index) => {
            const { w, h } = size(title);
            const mine = held?.title === title;
            const place = row.indexOf(title);
            const [face, text] = COVERS[index % COVERS.length]!;
            let lean = 0;
            let distance = 0;
            if (pulled && !mine) {
              const away = order.indexOf(title) - held.from;
              distance = Math.abs(away) - 1;
              // The one before the gap falls until its corner meets the other side, and the rest rest on it.
              const most = (Math.asin(Math.min(0.42, (size(held.title).w + GAP) / h)) * 180) / Math.PI;
              if (away < 0) lean = most * Math.max(0, 1 - distance * 0.22);
              else if (away === 1) lean = -3;
            }
            const x = mine && held.start ? left(order, held.from) + held.x : left(row, place);
            return (
              <button
                key={title}
                type="button"
                className="sp-leaning-shelf-book"
                aria-label={`${title}, ${place + 1} / ${items.length}`}
                aria-pressed={mine}
                data-held={mine || undefined}
                data-dragged={(mine && held.start && (held.x || held.y)) || undefined}
                data-grab={index === 2 || undefined}
                style={vars({
                  '--w': `${w}px`,
                  '--h': `${h}px`,
                  '--x': `${x}px`,
                  '--lag': `${distance * 70}ms`,
                  '--lean': `${mine ? (held.start ? Math.max(-9, Math.min(9, held.x / 14)) : 0) : lean}deg`,
                  '--lift': `${mine ? -84 + (held.start ? Math.max(-12, Math.min(20, held.y)) : 0) : 0}px`,
                  '--pivot': lean < 0 ? '0%' : '100%',
                  '--face': face,
                  '--text': text,
                })}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  lift(title, [event.clientX, event.clientY]);
                }}
                onPointerMove={carry}
                onPointerUp={() => drop(true)}
                onPointerCancel={() => drop(false)}
                onKeyDown={(event) => keys(event, title)}
                onBlur={() => held && !held.start && drop(false)}
                // Space and Enter are handled above, so their click must not run twice.
                onClick={(event) => event.preventDefault()}
              >
                <span className="sp-leaning-shelf-spine">
                  <span>{title}</span>
                </span>
              </button>
            );
          })}
        </div>
        <span className="sp-leaning-shelf-hint">{labels.hint}</span>
        <span className="sp-sr" role="status">
          {said}
        </span>
      </div>
    </>
  );
}
