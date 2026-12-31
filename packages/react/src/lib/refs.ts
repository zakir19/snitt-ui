import type { Ref, RefCallback } from 'react';

/** Hands the element to one ref and says how to take it back. */
function attach<T>(ref: Ref<T> | undefined, element: T): () => void {
  if (typeof ref === 'function') {
    const cleanup = ref(element);
    return typeof cleanup === 'function' ? cleanup : () => void ref(null);
  }
  if (!ref) return () => undefined;
  ref.current = element;
  return () => {
    ref.current = null;
  };
}

/**
 * One ref for an element that several want to have: ours, and the one the
 * person using the component passed. Each is cleared when the element goes, or
 * gets to run the clean-up it returned.
 *
 * It is a new function every time. Wrap it in `useMemo` when one of the refs
 * starts something that must not start again on every render.
 */
export function mergeRefs<T>(...refs: readonly (Ref<T> | undefined)[]): RefCallback<T> {
  return (element) => {
    if (element === null) return;
    const cleanups = refs.map((ref) => attach(ref, element));
    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  };
}
