'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({
  more: 'Load more',
  loaded: { one: '{count} more loaded', other: '{count} more loaded' },
  error: 'Could not load more.',
  retry: 'Try again',
  end: 'That is everything',
});

export type InfiniteScrollLabels = typeof defaultLabels;

export interface InfiniteScrollProps extends ComponentProps<'div'> {
  /** Whether there is more to fetch. When false the end line shows. */
  hasMore: boolean;
  /**
   * Fetches the next batch. Return the promise and the loading and error states
   * look after themselves.
   */
  onLoadMore: () => void | Promise<unknown>;
  /** A request is running. Only needed when `onLoadMore` returns nothing. */
  loading?: boolean;
  /** What went wrong. Only needed when `onLoadMore` returns nothing. */
  error?: ReactNode;
  /**
   * Loads by itself when the end comes near. Without it only the button does.
   * @default true
   */
  auto?: boolean;
  /**
   * How far before the end, in pixels, loading starts.
   * @default 200
   */
  margin?: number;
  /** Placeholders shown under the items while the next batch is on its way. */
  fallback?: ReactNode;
  /** Shown instead of the end line. `null` shows nothing. */
  end?: ReactNode;
  /** Replaces the built-in texts. `loaded` takes plural forms with `{count}` in them. */
  labels?: Partial<InfiniteScrollLabels>;
}

/** The nearest box that scrolls, or null when it is the page. */
function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) return null;
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

/**
 * Loads more as the end of a list comes near, with a button that always works,
 * and says when it is loading, when it failed and when there is no more.
 */
function InfiniteScroll({
  hasMore,
  onLoadMore,
  loading: loadingProp = false,
  error: errorProp,
  auto = true,
  margin = 200,
  fallback,
  end,
  labels: own,
  className,
  children,
  ...props
}: InfiniteScrollProps) {
  const labels = useLabels('infinite-scroll', defaultLabels, own);
  const locale = useLocale();

  const [ownLoading, setOwnLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Counts finished requests. One that answers at once never shows as `loading`. */
  const [rounds, setRounds] = useState(0);
  const loading = loadingProp || ownLoading;
  const error = errorProp ?? (failed ? labels.error : undefined);
  /** A load that brought nothing: asking again by itself would go round for ever. */
  const [stalled, setStalled] = useState(false);
  /** True while the last load is being counted. */
  const judging = useRef(false);
  const [judged, setJudged] = useState(0);

  const content = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  /** How many elements the last load added, or -1 when no load is being watched. */
  const added = useRef(-1);
  const focused = useRef(false);

  const load = (): void => {
    if (busy.current || loading || !hasMore) return;
    added.current = 0;
    setFailed(false);
    setStalled(false);
    const fail = (): void => {
      busy.current = false;
      setOwnLoading(false);
      setFailed(true);
      setRounds((now) => now + 1);
    };
    let result: void | Promise<unknown>;
    try {
      result = onLoadMore();
    } catch {
      fail();
      return;
    }
    if (!result || typeof result.then !== 'function') return;
    busy.current = true;
    setOwnLoading(true);
    result.then(() => {
      busy.current = false;
      setOwnLoading(false);
      setRounds((now) => now + 1);
    }, fail);
  };
  const latest = useRef(load);
  useLayoutEffect(() => {
    latest.current = load;
  });

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // What arrives after what was already there rises into place, a few one after another.
  useEffect(() => {
    const box = content.current;
    if (!box) return;
    const observer = new MutationObserver((records) => {
      if (added.current < 0) return;
      let place = 0;
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement) || node.hasAttribute('data-ghost')) continue;
          added.current += 1;
          if (place >= 6) continue;
          motion(node, { opacity: [0, 1], translate: ['0 8px', '0 0'] }, { spring: 'move', delay: place * 25, fill: 'backwards' });
          place += 1;
        }
      }
    });
    observer.observe(box, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  // Reads the error and `hasMore` as they are a frame later, without starting over when they change.
  const judge = useEffectEvent(() => {
    const count = added.current;
    added.current = -1;
    judging.current = false;
    setJudged((now) => now + 1);
    if (error) return;
    if (count > 0) announce(fillLabel(locale, labels.loaded, { count }));
    else if (hasMore) setStalled(true);
  });

  const was = useRef({ loading, rounds });
  useEffect(() => {
    const before = was.current;
    was.current = { loading, rounds };
    if (loading) {
      // With a `loading` prop the load may have been started from outside.
      if (added.current < 0) added.current = 0;
      return;
    }
    if (!before.loading && before.rounds === rounds) return;
    // A frame later, so what arrived has been counted. The end is not watched until then.
    judging.current = true;
    const frame = requestAnimationFrame(() => judge());
    return () => cancelAnimationFrame(frame);
  }, [loading, rounds]);

  const broken = Boolean(error);
  // Watches the end. Set up anew after every load, so a short list keeps filling its box.
  useEffect(() => {
    const element = footer.current;
    if (!element || !auto || !hasMore || loading || judging.current || broken || stalled) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) latest.current();
      },
      { root: scrollerOf(element), rootMargin: `0px 0px ${margin}px 0px` },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [auto, hasMore, loading, judged, broken, stalled, margin]);

  // A reason in words is said again when it changes, any other node once.
  const trouble = !error ? '' : typeof error === 'string' ? error : labels.error;
  useEffect(() => {
    if (trouble) announce(trouble, 'assertive');
  }, [trouble]);

  const had = useRef(hasMore);
  useLayoutEffect(() => {
    const before = had.current;
    had.current = hasMore;
    if (!before || hasMore) return;
    announce(labels.end);
    // The button is gone, so focus moves to the line that says why.
    if (focused.current) footer.current?.focus();
    focused.current = false;
  }, [hasMore, labels.end]);

  const closing =
    'h-px min-w-4 flex-1 bg-border transition-[scale] duration-300 starting:scale-x-0 motion-reduce:transition-none';

  return (
    <div data-slot="infinite-scroll" className={cn('flex w-full min-w-0 flex-col', className)} {...props}>
      <div ref={content} data-slot="infinite-scroll-content" aria-busy={loading || undefined}>
        {children}
      </div>
      {loading && fallback ? (
        <div aria-hidden="true" data-slot="infinite-scroll-fallback">
          {fallback}
        </div>
      ) : null}
      <div
        ref={footer}
        tabIndex={-1}
        data-slot="infinite-scroll-footer"
        data-state={!hasMore ? 'end' : loading ? 'loading' : error ? 'error' : 'idle'}
        className="sn-focus-inset flex min-h-14 flex-col items-center justify-center gap-2 rounded-lg py-2 text-sm"
      >
        {error && !loading && hasMore ? (
          <p data-slot="infinite-scroll-error" className="text-center text-destructive-ink">
            {error}
          </p>
        ) : null}
        {hasMore ? (
          <Button
            variant="outline"
            loading={loading}
            onClick={load}
            onFocus={() => {
              focused.current = true;
            }}
            onBlur={(event) => {
              const button = event.currentTarget;
              if (event.relatedTarget) focused.current = false;
              // A button that is removed blurs too. Still there a moment later, so someone left it.
              else {
                queueMicrotask(() => {
                  if (button.isConnected && document.activeElement !== button) focused.current = false;
                });
              }
            }}
          >
            {error && !loading ? labels.retry : labels.more}
          </Button>
        ) : end === undefined ? (
          // The two halves draw out from the words: the list closes here.
          <p data-slot="infinite-scroll-end" className="flex w-full items-center gap-3 text-muted-foreground">
            <span aria-hidden="true" className={cn(closing, 'origin-right rtl:origin-left')} />
            <span className="text-center">{labels.end}</span>
            <span aria-hidden="true" className={cn(closing, 'origin-left rtl:origin-right')} />
          </p>
        ) : (
          end
        )}
      </div>
    </div>
  );
}

export { InfiniteScroll };
