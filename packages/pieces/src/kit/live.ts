'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';

/**
 * Everything that runs on frames goes through here, so nothing works while
 * nobody is looking: off screen, in a hidden tab, with motion paused, or when
 * the system asks for less motion.
 */

export type Motion = 'running' | 'paused' | 'hidden' | 'reduced';

type Watcher = { inView: boolean; tell: () => void };
const watchers = new Map<Element, Set<Watcher>>();
let views: IntersectionObserver | undefined;
let pauses: MutationObserver | undefined;
let reduced: MediaQueryList | undefined;

const tellAll = (): void => watchers.forEach((group) => group.forEach((watcher) => watcher.tell()));

function begin(): void {
  views = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      watchers.get(target)?.forEach((watcher) => {
        watcher.inView = isIntersecting;
        watcher.tell();
      });
    }
  });
  // `data-motion="paused"` on any element stops the pieces inside it.
  pauses = new MutationObserver(tellAll);
  pauses.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-motion'] });
  reduced = matchMedia('(prefers-reduced-motion: reduce)');
  reduced.addEventListener('change', tellAll);
  document.addEventListener('visibilitychange', tellAll);
}

function end(): void {
  views?.disconnect();
  pauses?.disconnect();
  reduced?.removeEventListener('change', tellAll);
  document.removeEventListener('visibilitychange', tellAll);
  views = undefined;
}

/** Tells you whether an element may move right now, and again whenever that changes. */
export function watchMotion(element: Element, onChange: (motion: Motion) => void): () => void {
  if (!views) begin();
  let last: Motion | undefined;
  const watcher: Watcher = {
    inView: false,
    tell: () => {
      const motion: Motion = reduced?.matches
        ? 'reduced'
        : !watcher.inView || document.hidden
          ? 'hidden'
          : element.closest('[data-motion=paused]')
            ? 'paused'
            : 'running';
      if (motion !== last) onChange((last = motion));
    },
  };
  const group = watchers.get(element) ?? new Set();
  group.add(watcher);
  watchers.set(element, group);
  // Watching again makes the observer report where it is now.
  views?.unobserve(element);
  views?.observe(element);
  if (reduced?.matches) watcher.tell();
  return () => {
    group.delete(watcher);
    if (group.size) return;
    watchers.delete(element);
    views?.unobserve(element);
    if (!watchers.size) end();
  };
}

// --- one loop for the whole page -------------------------------------------

const running = new Set<(now: number) => void>();
let request = 0;

function tick(now: number): void {
  request = 0;
  running.forEach((run) => run(now));
  if (running.size) request = requestAnimationFrame(tick);
}

function join(run: (now: number) => void): () => void {
  running.add(run);
  request ||= requestAnimationFrame(tick);
  return () => {
    running.delete(run);
    if (running.size || !request) return;
    cancelAnimationFrame(request);
    request = 0;
  };
}

export interface Frame {
  /** Seconds it has been running. Time off screen does not count. */
  time: number;
  /** Seconds since the last frame, at most 0.05. */
  delta: number;
  /** True when this is a single picture for someone who asked for less motion. */
  still: boolean;
}

export interface FrameOptions {
  /** Which second to show when nothing may move. */
  still?: number;
  /** Set to false to stop. */
  active?: boolean;
}

/**
 * Calls `draw` on every frame while the element can be seen. Return `false`
 * when everything has come to rest: the loop stops until you call the function
 * this hook returns, from a pointer event for example. `wake(true)` draws at
 * once, for a canvas that was just emptied by a new size.
 */
export function useFrame(
  target: RefObject<Element | null>,
  draw: (frame: Frame) => boolean | void,
  { still = 2, active = true }: FrameOptions = {},
): (now?: unknown) => void {
  const paint = useEffectEvent(draw);
  const wake = useRef<(now: boolean) => void>(undefined);

  useEffect(() => {
    const element = target.current;
    if (!element || !active) return;
    let motion: Motion = 'hidden';
    let leave: (() => void) | undefined;
    let last = 0;
    let time = 0;
    let once = 0;

    const stop = (): void => {
      leave?.();
      leave = undefined;
    };
    const run = (now: number): void => {
      const delta = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      time += delta;
      if (paint({ time, delta, still: false }) === false) stop();
    };
    const start = (): void => {
      if (motion === 'running') {
        if (leave) return;
        last = 0;
        leave = join(run);
      } else if (motion === 'reduced' || (motion === 'paused' && !time)) {
        paint({ time: still, delta: 0, still: true });
      } else if (motion === 'paused') {
        // The same moment again: its size or its colours may have changed.
        paint({ time, delta: 0, still: false });
      }
    };
    wake.current = (now) => {
      if (now || motion === 'running') return start();
      // A handler often sets state just before or after it wakes the drawing. The one still picture has to show that.
      once ||= requestAnimationFrame(() => {
        once = 0;
        start();
      });
    };
    const unwatch = watchMotion(element, (now) => {
      motion = now;
      if (motion !== 'running') stop();
      start();
    });
    return () => {
      wake.current = undefined;
      cancelAnimationFrame(once);
      unwatch();
      stop();
    };
  }, [target, active, still]);

  // Strictly true, because it is also used as an event handler.
  return useCallback((now?: unknown) => wake.current?.(now === true), []);
}

/** Turns true once the element has been on screen. For things that arrive when you get to them. */
export function useSeen(target: RefObject<Element | null>, margin = '0px 0px -12% 0px'): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = target.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true);
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [target, margin, seen]);
  return seen;
}

/**
 * How far someone has scrolled through an element that is taller than the
 * screen, from 0 to 1, for a scene that has to know it in JavaScript. The scene
 * itself is the sticky first child. For everything CSS can do, use
 * `animation-timeline` instead.
 */
export function useScrollProgress(target: RefObject<HTMLElement | null>, onChange: (progress: number) => void): void {
  const tell = useEffectEvent(onChange);
  useEffect(() => {
    const element = target.current;
    const stage = element?.firstElementChild;
    if (!element || !stage) return;
    const read = (): void => {
      const outer = element.getBoundingClientRect();
      const inner = stage.getBoundingClientRect();
      const room = outer.height - inner.height;
      tell(room > 0 ? Math.max(0, Math.min(1, (inner.top - outer.top) / room)) : 0);
    };
    read();
    // Capture hears every box that scrolls, not only the page.
    document.addEventListener('scroll', read, { capture: true, passive: true });
    window.addEventListener('resize', read);
    return () => {
      document.removeEventListener('scroll', read, { capture: true });
      window.removeEventListener('resize', read);
    };
  }, [target]);
}

/** Whether the system asks for less motion. False on the server and in the first render. */
export function useReducedMotion(): boolean {
  const [less, setLess] = useState(false);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const read = (): void => setLess(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);
  return less;
}

/** The size of an element's content box. `initial` is what the server draws with. */
export function useSize(target: RefObject<Element | null>, initial: { width: number; height: number }): { width: number; height: number } {
  const [size, setSize] = useState(initial);
  useEffect(() => {
    const element = target.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize((old) => (Math.abs(old.width - width) < 0.5 && Math.abs(old.height - height) < 0.5 ? old : { width, height }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);
  return size;
}
