'use client';

import { useRef, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';

export interface HoldPoint {
  /** Pixels from the left and top edge of the element. The middle for a key. */
  x: number;
  y: number;
}

export interface HoldHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onKeyUp: (event: KeyboardEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
}

/**
 * Tells when something is held down, by pointer, finger, Enter or Space. Spread
 * what it returns on a button. `onEnd` always follows, also when the pointer
 * leaves or the window loses focus.
 */
export function useHold({ onStart, onEnd }: { onStart: (point: HoldPoint) => void; onEnd?: () => void }): HoldHandlers {
  const held = useRef(false);
  const end = (): void => {
    if (!held.current) return;
    held.current = false;
    onEnd?.();
  };
  const isKey = (key: string): boolean => key === 'Enter' || key === ' ';
  return {
    onPointerDown: ({ currentTarget, clientX, clientY, button }) => {
      if (button !== 0) return;
      const box = currentTarget.getBoundingClientRect();
      held.current = true;
      onStart({ x: ((clientX - box.left) / (box.width || 1)) * currentTarget.offsetWidth, y: ((clientY - box.top) / (box.height || 1)) * currentTarget.offsetHeight });
    },
    onPointerUp: end,
    onPointerLeave: end,
    onPointerCancel: end,
    onKeyDown: ({ key, repeat, currentTarget }) => {
      if (!isKey(key) || repeat || held.current) return;
      held.current = true;
      onStart({ x: currentTarget.offsetWidth / 2, y: currentTarget.offsetHeight / 2 });
    },
    onKeyUp: ({ key }) => {
      if (isKey(key)) end();
    },
    onBlur: end,
  };
}
