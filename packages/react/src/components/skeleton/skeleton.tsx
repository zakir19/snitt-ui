'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { motion, prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { loading: 'Loading', loaded: 'Content loaded' };

/** Faster than this and nobody saw the placeholder, so there is nothing to fade from. */
const TOO_FAST = 150;

/** A placeholder in the shape of what is coming. Give it a size with `className`. */
function Skeleton({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        'block animate-[snitt-skeleton_1600ms_ease-in-out_infinite] rounded-md border border-transparent bg-secondary motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}

export interface SkeletonTextProps extends ComponentProps<'span'> {
  /**
   * How many lines of text are coming.
   * @default 3
   */
  lines?: number;
}

/** Lines of text to come. Each takes one line height, so the real words land where it was. */
function SkeletonText({ lines = 3, className, ...props }: SkeletonTextProps) {
  return (
    <span data-slot="skeleton-text" aria-hidden="true" className={cn('block text-sm leading-5', className)} {...props}>
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className="flex h-[1lh] items-center">
          <Skeleton className={cn('h-[0.75em] w-full', index === lines - 1 && lines > 1 && 'w-3/5')} />
        </span>
      ))}
    </span>
  );
}

export interface SkeletonRevealProps extends ComponentProps<'div'> {
  /** While true the placeholder shows. */
  loading: boolean;
  /** Skeletons laid out like the content, so nothing moves when it arrives. */
  fallback: ReactNode;
  /** Read out once when loading starts and once when it is done. */
  labels?: Partial<typeof defaultLabels>;
}

/** Holds a region that is loading. The placeholder gives way to the content over the same space. */
function SkeletonReveal({ loading, fallback, labels, className, children, ...props }: SkeletonRevealProps) {
  const text = useLabels('skeleton', defaultLabels, labels);
  const [state, setState] = useState({ loading, leaving: false });
  if (state.loading !== loading) setState({ loading, leaving: !loading });
  const content = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const since = useRef<number | null>(null);
  const was = useRef(loading);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const before = was.current;
    was.current = loading;
    if (loading) announce(text.loading);
    else if (before) announce(text.loaded);
  }, [loading, text.loading, text.loaded]);

  useLayoutEffect(() => {
    if (loading) since.current = performance.now();
  }, [loading]);

  useLayoutEffect(() => {
    if (!state.leaving) return;
    const finish = (): void => setState((now) => ({ ...now, leaving: false }));
    const quick = since.current !== null && performance.now() - since.current < TOO_FAST;
    const old = ghost.current;
    const next = content.current;
    if (quick || !old || !next) {
      finish();
      return;
    }
    // One clean pass across the region: behind the edge is the content, ahead of
    // it the placeholder. With reduced motion the two simply cross-fade.
    const rtl = getComputedStyle(next).direction === 'rtl';
    const cut = (from: number, to: number): string => (rtl ? `inset(0 ${to}% 0 ${from}%)` : `inset(0 ${from}% 0 ${to}%)`);
    let out: Animation | undefined;
    if (prefersReducedMotion()) {
      out = motion(old, { opacity: [1, 0] }, { duration: 150, fill: 'forwards' });
      motion(next, { opacity: [0, 1] }, { duration: 150 });
    } else {
      out = motion(old, { clipPath: [cut(0, 0), cut(0, 100)] }, { spring: 'settle', fill: 'forwards' });
      motion(next, { clipPath: [cut(100, 0), cut(0, 0)] }, { spring: 'settle' });
    }
    if (!out) finish();
    else out.finished.then(finish, () => undefined);
  }, [state.leaving]);

  return (
    <div data-slot="skeleton-reveal" aria-busy={loading || undefined} className={cn('w-full', className)} {...props}>
      <AutoHeight>
        <div className="relative">
          {loading ? (
            <div aria-hidden="true">{fallback}</div>
          ) : (
            <div ref={content} data-slot="skeleton-content">
              {children}
            </div>
          )}
          {state.leaving ? (
            <div ref={ghost} data-ghost="" aria-hidden="true" inert className="pointer-events-none absolute inset-x-0 top-0">
              {fallback}
            </div>
          ) : null}
        </div>
      </AutoHeight>
    </div>
  );
}

export { Skeleton, SkeletonReveal, SkeletonText };
