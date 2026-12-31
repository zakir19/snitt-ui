'use client';

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { VelocityTracker } from '../../lib/gesture.ts';
import { glideFrom, motion } from '../../lib/motion.ts';
import { daysBetween, type DateString } from '../../lib/dates.ts';
import { isAllDay, resizeEvent, shiftEvent, snapTo, stamp, type CalendarEvent } from './layout.ts';

/** A finger has to rest this long before it takes hold, so that swiping still scrolls. */
const HOLD = 300;
/** A pointer travels this far before a press becomes a drag. */
const SLOP = 4;

export interface NewRange {
  start: string;
  end: string;
  allDay: boolean;
}

interface Spot {
  day: DateString;
  /** Minutes after midnight, unrounded. Zero in rows of whole days. */
  minutes: number;
}

export type DragState =
  | { kind: 'move' | 'end'; event: CalendarEvent; draft: CalendarEvent }
  | { kind: 'create'; range: NewRange }
  | null;

interface Landing {
  id: string;
  rect: DOMRect;
  velocity: [number, number];
}

export interface DragOptions {
  root: RefObject<HTMLElement | null>;
  step: number;
  /** The first minute drawn in the hour grid, and how tall an hour is. */
  dayStart: number;
  dayEnd: number;
  hourHeight: number;
  onChange: (next: CalendarEvent) => void;
  onCreate: ((range: NewRange) => void) | undefined;
  onDrop: (event: CalendarEvent) => void;
}

/**
 * Where a point is: the day, and in the hour grid the time. Targets carry
 * `data-drop` and `data-day`. Past an edge, the nearest target counts.
 */
function spotAt(root: HTMLElement, type: 'time' | 'day', x: number, y: number, options: DragOptions): Spot | undefined {
  let best: { node: HTMLElement; box: DOMRect; far: number } | undefined;
  for (const node of root.querySelectorAll<HTMLElement>(`[data-drop="${type}"]`)) {
    const box = node.getBoundingClientRect();
    const across = Math.max(box.left - x, 0, x - box.right);
    const down = type === 'day' ? Math.max(box.top - y, 0, y - box.bottom) : 0;
    const far = Math.hypot(across, down);
    if (!best || far < best.far) best = { node, box, far };
  }
  const day = best?.node.dataset.day;
  if (!best || !day) return undefined;
  const minutes =
    type === 'time'
      ? Math.min(options.dayEnd, Math.max(options.dayStart, options.dayStart + ((y - best.box.top) / options.hourHeight) * 60))
      : 0;
  return { day, minutes };
}

/** Moving, resizing and drawing events with a pointer. */
export function useEventDrag(options: DragOptions) {
  const [drag, setDrag] = useState<DragState>(null);
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  const landing = useRef<Landing | null>(null);
  const stop = useRef<(() => void) | null>(null);
  /** The click that follows a drag must not open the event. */
  const dragged = useRef(false);

  useEffect(() => () => stop.current?.(), []);

  // The event is in its new place: bring it there from where the hand let go.
  useLayoutEffect(() => {
    const from = landing.current;
    const root = latest.current.root.current;
    if (!from || !root || drag) return;
    landing.current = null;
    const found = [...root.querySelectorAll<HTMLElement>(`[data-event-id="${CSS.escape(from.id)}"]`)];
    const element = found[0];
    if (!element) return;
    const to = element.getBoundingClientRect();
    element.style.zIndex = '20';
    const travel = glideFrom(element, { x: from.rect.left - to.left, y: from.rect.top - to.top }, { velocity: from.velocity, spring: 'move' });
    const settle = motion(element, { scale: ['1.02', '1'] }, { spring: 'settle' });
    const rest = (): void => {
      element.style.zIndex = '';
    };
    const last = travel ?? settle;
    if (last) last.finished.then(rest, rest);
    else rest();
  });

  /** Waits for the press to become a drag, then follows the pointer until it lifts. */
  const follow = (
    down: ReactPointerEvent,
    handlers: {
      lift: () => void;
      move: (x: number, y: number) => void;
      drop: (cancelled: boolean) => void;
      /** Pressed and released without moving. */
      tap?: () => void;
    },
  ): void => {
    if (down.button !== 0 || stop.current) return;
    const touch = down.pointerType === 'touch';
    const origin = { x: down.clientX, y: down.clientY };
    const at = { ...origin };
    let lifted = false;
    let frame = 0;
    dragged.current = false;

    const lift = (): void => {
      lifted = true;
      dragged.current = true;
      handlers.lift();
      handlers.move(at.x, at.y);
      scroll();
    };
    // Near the top or bottom of the hours, they scroll under the pointer.
    const scroll = (): void => {
      const box = latest.current.root.current?.querySelector<HTMLElement>('[data-slot="event-calendar-scroller"]');
      if (box && box.scrollHeight > box.clientHeight) {
        const { top, bottom } = box.getBoundingClientRect();
        const way = at.y < top + 32 ? -1 : at.y > bottom - 32 ? 1 : 0;
        const before = box.scrollTop;
        box.scrollTop += way * 6;
        if (box.scrollTop !== before) handlers.move(at.x, at.y);
      }
      frame = requestAnimationFrame(scroll);
    };
    const timer = touch ? window.setTimeout(lift, HOLD) : 0;

    const onMove = (event: PointerEvent): void => {
      if (event.pointerId !== down.pointerId) return;
      at.x = event.clientX;
      at.y = event.clientY;
      if (lifted) return handlers.move(at.x, at.y);
      const far = Math.hypot(at.x - origin.x, at.y - origin.y);
      if (touch) {
        if (far > SLOP * 2) end(true);
      } else if (far > SLOP) lift();
    };
    const onUp = (event: PointerEvent): void => {
      if (event.pointerId === down.pointerId) end(false);
    };
    const onCancel = (event: PointerEvent): void => {
      if (event.pointerId === down.pointerId) end(true);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || !lifted) return;
      event.preventDefault();
      event.stopPropagation();
      end(true);
    };
    // Has to be there before the finger moves, or the browser will not let it stop the scroll.
    const hold = (event: TouchEvent): void => {
      if (lifted) event.preventDefault();
    };

    const end = (cancelled: boolean): void => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('touchmove', hold);
      stop.current = null;
      if (lifted) handlers.drop(cancelled);
      else if (!cancelled) handlers.tap?.();
      setTimeout(() => {
        dragged.current = false;
      });
    };
    stop.current = () => end(true);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('touchmove', hold, { passive: false });
  };

  /** Moves an event, or with `end` only its end. */
  const grab = (down: ReactPointerEvent<HTMLElement>, event: CalendarEvent, kind: 'move' | 'end'): void => {
    const root = latest.current.root.current;
    const source = (down.currentTarget as HTMLElement).closest<HTMLElement>('[data-event-id]');
    if (!root || !source) return;
    down.stopPropagation();
    const type = source.closest('[data-drop="time"]') ? 'time' : 'day';
    const origin = { x: down.clientX, y: down.clientY };
    const from = spotAt(root, type, origin.x, origin.y, latest.current);
    if (!from) return;
    const tracker = { x: new VelocityTracker(), y: new VelocityTracker() };
    let ghost: HTMLElement | undefined;
    let draft = event;

    follow(down, {
      lift: () => {
        if (kind === 'move') {
          const box = source.getBoundingClientRect();
          const outer = root.getBoundingClientRect();
          ghost = source.cloneNode(true) as HTMLElement;
          ghost.setAttribute('data-ghost', '');
          ghost.setAttribute('aria-hidden', 'true');
          ghost.removeAttribute('data-event-id');
          ghost.inert = true;
          Object.assign(ghost.style, {
            position: 'absolute',
            left: `${box.left - outer.left}px`,
            top: `${box.top - outer.top}px`,
            width: `${box.width}px`,
            height: `${box.height}px`,
            margin: '0',
            zIndex: '30',
            pointerEvents: 'none',
            boxShadow: 'var(--shadow-lg)',
            // A timed event in the month has no block of its own. In the hand it needs one.
            backgroundColor: 'color-mix(in oklab, var(--tone) 20%, var(--color-card))',
          });
          root.append(ghost);
          motion(ghost, { scale: ['1', '1.02'], borderRadius: ['6px', '14px'] }, { spring: 'loose', fill: 'forwards' });
        }
        setDrag({ kind, event, draft: event });
      },
      move: (x, y) => {
        tracker.x.add(x);
        tracker.y.add(y);
        if (ghost) ghost.style.translate = `${x - origin.x}px ${y - origin.y}px`;
        const to = spotAt(root, type, x, y, latest.current);
        if (!to) return;
        const { step } = latest.current;
        const days = daysBetween(from.day, to.day);
        // The distance snaps, not the time: something at 09:05 stays five past.
        const minutes = type === 'time' ? snapTo(to.minutes - from.minutes, step) : 0;
        const next = kind === 'move' ? shiftEvent(event, days, minutes) : resizeEvent(event, type === 'time' && !isAllDay(event) ? 0 : days, minutes, step);
        if (next.start === draft.start && next.end === draft.end) return;
        draft = next;
        setDrag({ kind, event, draft });
      },
      drop: (cancelled) => {
        if (ghost) {
          // Measured without the lift, so the landing starts from where the hand has it.
          landing.current = {
            id: event.id,
            rect: ghost.getBoundingClientRect(),
            velocity: cancelled ? [0, 0] : [tracker.x.read(), tracker.y.read()],
          };
          ghost.remove();
        }
        setDrag(null);
        if (!cancelled && (draft.start !== event.start || draft.end !== event.end)) {
          latest.current.onChange(draft);
          latest.current.onDrop(draft);
        }
      },
    });
  };

  /** Draws a new event over empty time or empty days. */
  const draw = (down: ReactPointerEvent<HTMLElement>): void => {
    const { root: ref, onCreate } = latest.current;
    const root = ref.current;
    const target = down.target as HTMLElement;
    // A popover is drawn elsewhere on the page, but React passes its presses up through the day that opened it.
    if (!root || !onCreate || !down.currentTarget.contains(target) || target.closest('button, [data-event-id]')) return;
    const type = down.currentTarget.dataset.drop === 'time' ? 'time' : 'day';
    const from = spotAt(root, type, down.clientX, down.clientY, latest.current);
    if (!from) return;
    const { step } = latest.current;
    const floor = (minutes: number): number => Math.min(Math.floor(minutes / step) * step, latest.current.dayEnd - step);
    let range: NewRange | undefined;

    const between = (to: Spot): NewRange => {
      if (type === 'day') {
        return from.day <= to.day ? { start: from.day, end: to.day, allDay: true } : { start: to.day, end: from.day, allDay: true };
      }
      // Time is drawn down one column. Sideways movement is not a longer event.
      const first = floor(from.minutes);
      const last = floor(to.minutes);
      return {
        start: stamp(from.day, Math.min(first, last)),
        end: stamp(from.day, Math.max(first, last) + step),
        allDay: false,
      };
    };

    follow(down, {
      lift: () => undefined,
      move: (x, y) => {
        const to = spotAt(root, type, x, y, latest.current);
        if (!to) return;
        const next = between(to);
        if (next.start === range?.start && next.end === range.end) return;
        range = next;
        setDrag({ kind: 'create', range });
      },
      drop: (cancelled) => {
        setDrag(null);
        if (!cancelled && range) latest.current.onCreate?.(range);
      },
      // A click takes an hour, or the day.
      tap: () => {
        const start = floor(from.minutes);
        latest.current.onCreate?.(
          type === 'day' ? between(from) : { start: stamp(from.day, start), end: stamp(from.day, start + 60), allDay: false },
        );
      },
    });
  };

  return { drag, grab, draw, dragged };
}
