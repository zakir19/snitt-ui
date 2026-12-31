'use client';

import { useEffect, useState, type RefObject } from 'react';

export interface InViewOptions {
  /** Grows or shrinks the viewport, for example `200px` to start early. */
  margin?: string;
  /** How much of the element has to be visible, 0 to 1. */
  amount?: number;
  /** Stays true after the first time. */
  once?: boolean;
}

/** Whether an element is on screen. False on the server and on the first render. */
export function useInView(
  ref: RefObject<Element | null>,
  { margin = '0px', amount = 0, once = false }: InViewOptions = {},
): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { rootMargin: margin, threshold: amount },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, margin, amount, once]);

  return inView;
}
