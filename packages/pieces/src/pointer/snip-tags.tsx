'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import { spotOn } from '../kit/pointer.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-snip-tags{position:relative;display:grid;gap:14px;width:min(100%,460px)}
.sp-snip-tags-rail{position:relative;touch-action:pan-y;user-select:none;cursor:crosshair;padding-bottom:26px}
.sp-snip-tags-rail::before{content:'';display:block;height:5px;border-radius:3px;background:var(--sp-ink)}
.sp-snip-tags ul{display:flex;flex-wrap:wrap;gap:0 7px;padding-inline:6px}
.sp-snip-tags li{position:relative;display:grid;justify-items:center;transform-origin:50% 0}
.sp-snip-tags-string{width:2px;height:34px;background:var(--sp-edge)}
.sp-snip-tags-tag{display:flex;align-items:center;gap:2px;min-height:40px;padding-inline-start:11px;border-radius:7px;background:var(--sp-card);border:1.5px solid var(--sp-ink);font-weight:600;font-size:14px;white-space:nowrap}
.sp-snip-tags-tag button{width:29px;height:40px;display:grid;place-items:center}
.sp-snip-tags-tag svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.sp-snip-tags-line{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.sp-snip-tags-undo{justify-self:start;min-height:44px;padding-inline:16px;border-radius:10px;border:1.5px solid var(--sp-edge);font-weight:600;font-size:15px}
.sp-snip-tags-undo[aria-disabled=true]{color:var(--sp-quiet);border-color:var(--sp-line);cursor:default}
.sp-snip-tags [data-falling]{position:absolute;pointer-events:none}
@media (forced-colors:active){.sp-snip-tags-rail::before,.sp-snip-tags-string{background:CanvasText}}
`;

export interface SnipTagsProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** The filters that hang there at first. */
  defaultTags: readonly string[];
  /** Called with what is left. */
  onTagsChange?: (tags: readonly string[]) => void;
  /** The words around it. `{tag}` is filled in. */
  labels?: { list: string; remove: string; undo: string };
}

/** Do two lines cross? Each is x and y from, x and y to. */
const cross = ([ax, ay, bx, by]: readonly number[], [cx, cy, dx, dy]: readonly number[]): boolean => {
  const side = (px = 0, py = 0, qx = 0, qy = 0, rx = 0, ry = 0): number => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return side(ax, ay, bx, by, cx, cy) !== side(ax, ay, bx, by, dx, dy) && side(cx, cy, dx, dy, ax, ay) !== side(cx, cy, dx, dy, bx, by);
};

/** Filters that hang on strings. Swipe across the strings and every one you cross parts, and its tag drops away. Undo ties the last ones back. */
export function SnipTags({ defaultTags, onTagsChange, labels = { list: 'Filters', remove: 'Remove {tag}', undo: 'Tie them back' }, className, ...props }: SnipTagsProps) {
  const [tags, setTags] = useState<readonly string[]>(defaultTags);
  const [past, setPast] = useState<readonly (readonly string[])[]>([]);
  const rail = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const line = useRef<SVGPolylineElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ points: [number, number][]; cut: Set<string> } | null>(null);

  // Whatever was cut or tied back, all that hang there feel it.
  const isTouched = useRef(false);
  useLayoutEffect(() => {
    if (!isTouched.current) return;
    [...(list.current?.children ?? [])].forEach((item, index) => animate(item, { rotate: ['0deg', '5deg', '-3.5deg', '2deg', '-1deg', '0deg'] }, { duration: 900, delay: index * 30, easing: 'ease-in-out' }));
  }, [tags]);

  const change = (next: readonly string[]): void => {
    isTouched.current = true;
    setTags(next);
    onTagsChange?.(next);
  };
  const itemOf = (tag: string): HTMLElement | undefined => [...(list.current?.children ?? [])].find((item) => (item as HTMLElement).dataset.tag === tag) as HTMLElement | undefined;

  /** The tag falls as it hung, and a stump of string stays on it. */
  const drop = (tag: string): void => {
    const item = itemOf(tag);
    if (!item || !rail.current) return;
    const { offsetLeft, offsetTop, offsetWidth } = item;
    const copy = item.cloneNode(true) as HTMLElement;
    copy.dataset.falling = '';
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    Object.assign(copy.style, { left: `${offsetLeft}px`, top: `${offsetTop}px`, width: `${offsetWidth}px` }); // lint-ok: physical - where it was measured
    rail.current.append(copy);
    const falls = animate(copy, { translate: ['0 0', '6px 190px'], rotate: ['0deg', `${offsetLeft % 2 ? 24 : -21}deg`], opacity: [1, 1, 0] }, { duration: 620, easing: 'cubic-bezier(.45,0,.9,.55)', fill: 'forwards' });
    const gone = (): void => copy.remove();
    if (falls) void falls.finished.then(gone, gone);
    else gone();
  };
  const cut = (gone: readonly string[]): void => {
    if (!gone.length) return;
    gone.forEach(drop);
    setPast([...past, tags]);
    change(tags.filter((tag) => !gone.includes(tag)));
  };

  const move = (event: PointerEvent): void => {
    if (!swipe.current || !rail.current) return;
    const { x, y } = spotOn(rail.current, event);
    const { points, cut: done } = swipe.current;
    const last = points.at(-1);
    points.push([x, y]);
    line.current?.setAttribute('points', points.slice(-14).map((point) => point.map((value) => value.toFixed(1)).join(',')).join(' '));
    if (!last) return;
    for (const tag of tags) {
      const string = itemOf(tag)?.querySelector<HTMLElement>('.sp-snip-tags-string');
      if (!string || done.has(tag)) continue;
      const item = string.parentElement!;
      const [middle, top] = [item.offsetLeft + item.offsetWidth / 2, item.offsetTop];
      if (cross([...last, x, y], [middle, top, middle, top + string.offsetHeight])) done.add(tag);
    }
  };
  const end = (): void => {
    if (!swipe.current) return;
    cut(tags.filter((tag) => swipe.current!.cut.has(tag)));
    swipe.current = null;
    line.current?.setAttribute('points', '');
  };

  return (
    <>
      <Style name="snip-tags">{css}</Style>
      <div {...props} className={classes('sp sp-snip-tags', className)}>
        <div
          ref={rail}
          className="sp-snip-tags-rail"
          onPointerDown={(event) => {
            if (event.button !== 0 || (event.target as Element).closest('button')) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            swipe.current = { points: [], cut: new Set() };
            move(event);
          }}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        >
          <ul ref={list} aria-label={labels.list}>
            {tags.map((tag) => (
              <li key={tag} data-tag={tag}>
                <span className="sp-snip-tags-string" />
                <span className="sp-snip-tags-tag">
                  {tag}
                  <button
                    type="button"
                    aria-label={labels.remove.replace('{tag}', tag)}
                    onClick={() => {
                      cut([tag]);
                      undo.current?.focus({ preventScroll: true });
                    }}
                  >
                    <svg viewBox="0 0 14 14" aria-hidden="true">
                      <path d="M2 2l10 10M12 2 2 12" />
                    </svg>
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <svg className="sp-snip-tags-line" aria-hidden="true">
            <polyline ref={line} />
          </svg>
        </div>
        <button
          ref={undo}
          type="button"
          className="sp-snip-tags-undo"
          aria-disabled={!past.length}
          onClick={() => {
            const last = past.at(-1);
            if (!last) return;
            setPast(past.slice(0, -1));
            change(last);
          }}
        >
          {labels.undo}
        </button>
      </div>
    </>
  );
}
