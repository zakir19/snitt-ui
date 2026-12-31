'use client';

import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';

export interface Pointer {
  /** Pixels from the left and top edge of the element. */
  x: number;
  y: number;
  /** The same from 0 to 1. */
  u: number;
  v: number;
  /** Whether it is over the element. A finger only counts while it touches. */
  inside: boolean;
  /** Whether a button or finger is down. */
  down: boolean;
}

/** Where a pointer starts before anyone has pointed: in the middle, outside. */
export const NOWHERE: Pointer = { x: 0, y: 0, u: 0.5, v: 0.5, inside: false, down: false };

/**
 * Follows the pointer over an element without rendering anything. Read
 * `.current` while drawing, and use `onChange` to wake a loop that is at rest.
 */
export function usePointer(target: RefObject<Element | null>, onChange?: (pointer: Pointer) => void): RefObject<Pointer> {
  const pointer = useRef<Pointer>({ ...NOWHERE });
  const tell = useEffectEvent((next: Pointer) => onChange?.(next));

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    const read = (event: Event): void => {
      const { clientX, clientY, type, buttons } = event as PointerEvent;
      const box = element.getBoundingClientRect();
      const state = pointer.current;
      state.u = box.width ? (clientX - box.left) / box.width : 0.5;
      state.v = box.height ? (clientY - box.top) / box.height : 0.5;
      // Its own size, not the size on screen, so it still fits when a parent is scaled.
      state.x = state.u * (element instanceof HTMLElement ? element.offsetWidth : box.width);
      state.y = state.v * (element instanceof HTMLElement ? element.offsetHeight : box.height);
      state.inside = type !== 'pointerleave' && type !== 'pointercancel';
      state.down = state.inside && buttons > 0;
      tell(state);
    };
    const events = ['pointerenter', 'pointermove', 'pointerdown', 'pointerup', 'pointerleave', 'pointercancel'];
    for (const name of events) element.addEventListener(name, read, { passive: true });
    return () => {
      for (const name of events) element.removeEventListener(name, read);
    };
  }, [target]);

  return pointer;
}

/**
 * How much larger than itself an element is shown, for drags: divide the way a finger
 * went by it, or the piece runs ahead of the finger in a gallery. Ask an element that
 * is not turned, such as the parent of the one that moves.
 */
export function scaleOf(element: Element | null): number {
  if (!(element instanceof HTMLElement) || !element.offsetWidth) return 1;
  return element.getBoundingClientRect().width / element.offsetWidth || 1;
}

/**
 * Where on an element something happened, in the element's own pixels. A piece may
 * be shown smaller or larger than it is, in a gallery or on a poster, and then the
 * pixels of the screen are not its own.
 */
export function spotOn(element: Element, { clientX, clientY }: { clientX: number; clientY: number }): { x: number; y: number } {
  const box = element.getBoundingClientRect();
  const isBox = element instanceof HTMLElement;
  return {
    x: ((clientX - box.left) / (box.width || 1)) * (isBox ? element.offsetWidth : box.width),
    y: ((clientY - box.top) / (box.height || 1)) * (isBox ? element.offsetHeight : box.height),
  };
}
