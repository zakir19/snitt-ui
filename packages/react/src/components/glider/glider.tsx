'use client';

import { useLayoutEffect, useMemo, useRef, type ComponentProps } from 'react';
import { prefersReducedMotion, restTime, springAt, travel, type SpringSettings } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

const EDGES = ['top', 'right', 'bottom', 'left'] as const;
type Edge = (typeof EDGES)[number];

/** Distance from each edge of the container to the same edge of the item. */
type Box = Record<Edge, number>;

// The edge in front arrives first and the one behind catches up, so the piece
// stretches on its way instead of being teleported stiffly.
const LEADING: SpringSettings = { bounce: 0.12, duration: 260 };
const TRAILING: SpringSettings = { bounce: 0.12, duration: 400 };
const QUICK: SpringSettings = { bounce: 0, duration: 170 };

/** What the four edges are measured from, in the coordinates of the container's padding box. */
interface Area {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Layout position inside the container. Unlike a client rect it ignores running transforms. */
function placeWithin(element: HTMLElement, container: HTMLElement): { left: number; top: number } {
  let left = 0;
  let top = 0;
  let node: HTMLElement | null = element;
  while (node && node !== container) {
    left += node.offsetLeft;
    top += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return { left, top };
}

/** Negative values are fine: an item scrolled out of a box is still where it is. */
function boxWithin(element: HTMLElement, container: HTMLElement, area: Area): Box {
  const place = placeWithin(element, container);
  const left = place.left - area.left;
  const top = place.top - area.top;
  return { top, left, right: area.width - left - element.offsetWidth, bottom: area.height - top - element.offsetHeight };
}

/** The items a layer on top copies: the container's own children. */
function itemsOf(container: HTMLElement, layer: HTMLElement): HTMLElement[] {
  return [...container.children].filter(
    (item): item is HTMLElement => item instanceof HTMLElement && item !== layer && !item.hasAttribute('data-ghost'),
  );
}

/**
 * An absolute child is laid out against the client box. A layer on top clips
 * what it holds, so in a box that scrolls it has to reach as far as the items
 * do, in either direction. The scroll size would also count a touch target that
 * overflows an item, so it is not used.
 */
function areaOf(layer: HTMLElement, container: HTMLElement, invert: boolean): Area {
  const area = { left: 0, top: 0, width: container.clientWidth, height: container.clientHeight };
  if (!invert) return area;
  let right = area.width;
  let bottom = area.height;
  for (const item of itemsOf(container, layer)) {
    const { left, top } = placeWithin(item, container);
    area.left = Math.min(area.left, left);
    area.top = Math.min(area.top, top);
    right = Math.max(right, left + item.offsetWidth);
    bottom = Math.max(bottom, top + item.offsetHeight);
  }
  area.width = right - area.left;
  area.height = bottom - area.top;
  Object.assign(layer.style, {
    left: `${area.left}px`,
    top: `${area.top}px`,
    width: `${area.width}px`,
    height: `${area.height}px`,
    right: 'auto',
    bottom: 'auto',
  });
  return area;
}

const isSame = (a: Box, b: Box): boolean => EDGES.every((edge) => Math.abs(a[edge] - b[edge]) < 0.5);

interface Flight {
  from: Box;
  to: Box;
  springs: Record<Edge, SpringSettings>;
  velocity: Box;
  animation: Animation;
}

/**
 * Moves the window of an inverting glider. All four edges and the corners have
 * to be in one `clip-path`, so their springs are worked out here and handed to
 * the browser as frames. A move that is interrupted passes on its place and
 * speed.
 */
function slideWindow(layer: HTMLElement, from: Box, to: Box, corner: number, quick: boolean, running?: Flight): Flight | undefined {
  const zero = { top: 0, right: 0, bottom: 0, left: 0 };
  const start = { ...from };
  const velocity: Box = { ...zero };

  if (running?.animation.playState === 'running' && typeof running.animation.currentTime === 'number') {
    const time = running.animation.currentTime / 1000;
    for (const edge of EDGES) {
      const { position, speed } = springAt(time, running.springs[edge], running.velocity[edge]);
      const distance = running.from[edge] - running.to[edge];
      start[edge] = running.to[edge] + distance * (1 - position);
      const next = start[edge] - to[edge];
      velocity[edge] = Math.abs(next) < 1 ? 0 : Math.max(-30, Math.min(30, (distance * speed) / next));
    }
    running.animation.cancel();
  }

  // Each inset shrinks as its edge moves outwards, and that edge leads.
  const pick = (edge: Edge): SpringSettings => (quick ? QUICK : start[edge] > to[edge] ? LEADING : TRAILING);
  const springs = { top: pick('top'), right: pick('right'), bottom: pick('bottom'), left: pick('left') };
  const seconds = Math.max(...EDGES.map((edge) => restTime(springs[edge], velocity[edge])));
  const steps = Math.ceil(seconds * 60);

  const frames = Array.from({ length: steps + 1 }, (_, step) => {
    let fastest = 0;
    const insets = EDGES.map((edge) => {
      const { position, speed } = springAt((step / steps) * seconds, springs[edge], velocity[edge]);
      const distance = start[edge] - to[edge];
      fastest = Math.max(fastest, Math.abs(distance * speed));
      return `${(to[edge] + distance * (step === steps ? 0 : 1 - position)).toFixed(2)}px`;
    });
    // At speed the corners square up, and they round off again as it lands.
    const round = corner - (corner - Math.min(corner, 6)) * Math.min(1, fastest / 1400);
    return `inset(${insets.join(' ')} round ${round.toFixed(1)}px)`;
  });

  const animation = layer.animate({ clipPath: frames }, { duration: seconds * 1000, easing: 'linear' });
  return { from: start, to, springs, velocity, animation };
}

/** Copies what the items say into the layer, at the same places, so the text can change colour under its edge. */
function mirrorItems(layer: HTMLElement, container: HTMLElement): void {
  const area = areaOf(layer, container, true);
  const copies = itemsOf(container, layer).map((item) => {
    const box = boxWithin(item, container, area);
    // `offsetWidth` is rounded to whole pixels, which is enough to cut off a label.
    const { width, height } = getComputedStyle(item);
    const copy = item.cloneNode(true) as HTMLElement;
    for (const node of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
      node.removeAttribute('id');
      node.removeAttribute('name');
      node.removeAttribute('for');
      node.removeAttribute('tabindex');
      node.removeAttribute('data-slot');
    }
    copy.setAttribute('data-ghost', '');
    Object.assign(copy.style, {
      position: 'absolute',
      margin: '0',
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: width.endsWith('px') ? width : `${item.offsetWidth}px`,
      height: height.endsWith('px') ? height : `${item.offsetHeight}px`,
    });
    return copy;
  });
  layer.replaceChildren(...copies);
}

export interface GliderProps extends Omit<ComponentProps<'span'>, 'children'> {
  /**
   * Which item it sits under, as a selector on a state attribute, for example
   * `[data-pressed]` or `[aria-current=page]`.
   */
  match: string;
  /**
   * `stretch` for a choice that changes now and then. `quick` for a highlight
   * that follows the pointer. Under the keyboard a highlight jumps.
   * @default 'stretch'
   */
  pace?: 'stretch' | 'quick';
  /**
   * Lies on top instead of underneath, and turns the text it covers to the
   * opposite colour exactly at its edge. For ink on a light block. The items
   * have to be its direct siblings.
   * @default false
   */
  invert?: boolean;
}

/**
 * A piece that slides to whichever item in its parent is active. Put it last
 * inside a container that is `relative isolate`. While it is there the container
 * has a `data-gliding` attribute, so items know not to draw the state themselves.
 */
function Glider({ match, pace = 'stretch', invert = false, className, ref: forwarded, ...props }: GliderProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const refs = useMemo(() => mergeRefs(ref, forwarded), [forwarded]);

  useLayoutEffect(() => {
    const glider = ref.current;
    const container = glider?.parentElement;
    if (!glider || !container) return;
    let current: Box | undefined;
    let flight: Flight | undefined;

    const place = (animate: boolean): void => {
      // Not a copy: the ones in an inverting glider keep the state they were made with.
      const target = [...container.querySelectorAll<HTMLElement>(match)].find((item) => !item.closest('[data-ghost]'));
      if (!target || !target.offsetWidth) {
        current = undefined;
        glider.removeAttribute('data-on');
        return;
      }
      const next = boxWithin(target, container, areaOf(glider, container, invert));
      const last = current;
      current = next;
      glider.toggleAttribute('data-on', true);
      glider.dataset.variant = target.dataset.variant ?? '';
      if (last && isSame(last, next)) return;

      // Someone going through the items with the keyboard is quick: the choice
      // hurries along and the highlight is simply there.
      const byKeyboard = container.querySelector(':focus-visible') !== null;
      const moves = last && animate && !prefersReducedMotion() && !(byKeyboard && pace === 'quick');
      const quick = byKeyboard || pace === 'quick';

      if (invert) {
        const corner = Number.parseFloat(getComputedStyle(glider).borderTopLeftRadius) || 0;
        glider.style.clipPath = `inset(${EDGES.map((edge) => `${next[edge]}px`).join(' ')} round ${corner}px)`;
        if (moves) flight = slideWindow(glider, last, next, corner, quick, flight);
        else flight?.animation.cancel();
        return;
      }
      for (const edge of EDGES) glider.style[edge] = `${next[edge]}px`;
      if (!moves) return;
      for (const edge of EDGES) {
        const distance = last[edge] - next[edge];
        const spring = quick ? QUICK : distance > 0 ? LEADING : TRAILING;
        travel(glider, edge, [distance], { spring, rest: next[edge] });
      }
    };

    if (invert) mirrorItems(glider, container);
    place(false);
    // Until this moment, which is never on the server, items draw their own background.
    container.setAttribute('data-gliding', invert ? 'invert' : '');

    const attributes = [...match.matchAll(/\[([\w-]+)/g)].map((found) => found[1] ?? '');
    const options = { subtree: true, attributes: true, attributeFilter: attributes, childList: true, characterData: invert };
    const changes = new MutationObserver((records) => {
      const own = records.filter(({ target }) => target !== glider && !glider.contains(target));
      if (!own.length) return;
      // Also when only an attribute changed: what a copy looks like may follow from it.
      if (invert) mirrorItems(glider, container);
      place(true);
    });
    changes.observe(container, options);

    // A new size is not a new choice, so it follows without sliding.
    const size = new ResizeObserver(() => {
      if (invert) mirrorItems(glider, container);
      place(false);
    });
    size.observe(container);
    for (const child of container.children) if (child !== glider) size.observe(child);
    return () => {
      container.removeAttribute('data-gliding');
      changes.disconnect();
      size.disconnect();
      flight?.animation.cancel();
    };
  }, [match, pace, invert]);

  return (
    <span
      ref={refs}
      aria-hidden="true"
      inert={invert}
      data-slot="glider"
      className={cn(
        'pointer-events-none absolute [:where(&)]:rounded-loose bg-foreground opacity-0 transition-[opacity,background-color] duration-120 data-on:opacity-100',
        invert
          ? 'inset-0 z-1 overflow-clip text-background forced-colors:hidden *:border-transparent! *:bg-transparent! *:text-current! *:before:hidden! *:after:hidden!'
          // The edge only shows in forced colours, where the fill is gone.
          : '-z-1 border border-transparent',
        className,
      )}
      {...props}
    />
  );
}

export { Glider };
