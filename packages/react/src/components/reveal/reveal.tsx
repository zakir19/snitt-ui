'use client';

import { useRender } from '@base-ui/react/use-render';
import { createContext, use, useCallback, useRef, type ComponentProps, type ReactElement } from 'react';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';

/** How far apart the members of a group start, and how many get a delay of their own. */
const STEP = 25;
const STEPS = 6;

/** Collects the members of a group that are reached together. */
type Queue = (element: HTMLElement, start: (delay: number) => void) => void;

const RevealGroupContext = createContext<Queue | null>(null);

/**
 * Waits for the element to be scrolled to, then brings it in once. What is on
 * screen, or above it, when the page arrives is never touched, so nothing that
 * was seen disappears, and without JavaScript everything is simply there.
 */
function watch(element: HTMLElement, queue: Queue | null): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => undefined;
  let near: IntersectionObserver | undefined;
  let whole: IntersectionObserver | undefined;

  const stop = (): void => {
    near?.disconnect();
    whole?.disconnect();
    element.removeEventListener('focusin', show);
  };

  const show = (): void => {
    if (!element.hasAttribute('data-reveal')) return;
    stop();
    if (queue) queue(element, start);
    else start(0);
  };

  const start = (delay: number): void => {
    element.removeAttribute('data-reveal');
    // Held at the beginning while it waits its turn.
    motion(element, { opacity: [0, 1] }, { duration: 220, delay, fill: 'backwards' });
    motion(element, { translate: ['0 12px', '0 0'] }, { spring: 'move', delay, fill: 'backwards' });
  };

  const first = new IntersectionObserver(([entry]) => {
    first.disconnect();
    if (!entry || entry.isIntersecting || entry.boundingClientRect.top <= 0) return;
    element.setAttribute('data-reveal', 'waiting');
    // A little way in, so the movement happens where it can be seen.
    near = new IntersectionObserver(([next]) => next?.isIntersecting && show(), { rootMargin: '0px 0px -48px 0px' });
    // The very end of a page cannot be scrolled that far in.
    whole = new IntersectionObserver(([next]) => next && next.intersectionRatio >= 0.99 && show(), { threshold: 0.99 });
    near.observe(element);
    whole.observe(element);
    element.addEventListener('focusin', show);
  });
  first.observe(element);

  return () => {
    first.disconnect();
    stop();
    element.removeAttribute('data-reveal');
  };
}

function useReveal(queue: Queue | null): (element: HTMLElement | null) => (() => void) | undefined {
  return useCallback((element: HTMLElement | null) => (element ? watch(element, queue) : undefined), [queue]);
}

export interface RevealProps extends ComponentProps<'div'> {
  /** Renders something else than a `div`, such as `<li />` or `<section />`. */
  render?: ReactElement;
}

/** Content that comes in, once, when you scroll to it. */
function Reveal({ render, className, ref, ...props }: RevealProps) {
  const own = useReveal(use(RevealGroupContext));
  return useRender({
    defaultTagName: 'div',
    render: render as useRender.RenderProp,
    ref: [own, ref ?? null],
    props: {
      'data-slot': 'reveal',
      // Hidden only while it waits below the screen, and never on paper.
      className: cn('data-reveal:opacity-0 print:data-reveal:opacity-100', className),
      ...props,
    },
  });
}

export interface RevealGroupProps extends ComponentProps<'div'> {
  /** Renders something else than a `div`, such as `<ul />`. */
  render?: ReactElement;
}

/** Reveals reached at the same time start one just after the other. */
function RevealGroup({ render, ref, ...props }: RevealGroupProps) {
  const reached = useRef<Parameters<Queue>[]>([]);
  // Observers report in no fixed order, so a frame's worth is put in page order first.
  const queue = useCallback<Queue>((member, start) => {
    reached.current.push([member, start]);
    if (reached.current.length > 1) return;
    requestAnimationFrame(() => {
      reached.current
        .splice(0)
        .sort(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        .forEach(([, begin], index) => begin(Math.min(index, STEPS - 1) * STEP));
    });
  }, []);
  const element = useRender({
    defaultTagName: 'div',
    render: render as useRender.RenderProp,
    ref,
    props: { 'data-slot': 'reveal-group', ...props },
  });
  return <RevealGroupContext value={queue}>{element}</RevealGroupContext>;
}

export { Reveal, RevealGroup };
