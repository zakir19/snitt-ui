'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export interface ControllableStateOptions<T> {
  /** The value when the parent owns it. Leave undefined to let the hook own it. */
  value?: T;
  /** The starting value when the hook owns it. */
  defaultValue: T;
  /** Called with every new value, whoever owns it. */
  onChange?: (value: T) => void;
}

/** State that works both controlled and uncontrolled, like a native input. */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: ControllableStateOptions<T>): [T, (next: T | ((current: T) => T)) => void] {
  const [own, setOwn] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : own;

  const latest = useRef(current);
  useLayoutEffect(() => {
    latest.current = current;
  });

  const setValue = useCallback(
    (next: T | ((current: T) => T)) => {
      const resolved = typeof next === 'function' ? (next as (current: T) => T)(latest.current) : next;
      if (Object.is(resolved, latest.current)) return;
      if (!isControlled) {
        // Two updates in one event have to build on each other. A controlled
        // parent may refuse the change, so there only the prop counts.
        latest.current = resolved;
        setOwn(() => resolved);
      }
      onChange?.(resolved);
    },
    [isControlled, onChange],
  );

  return [current, setValue];
}
