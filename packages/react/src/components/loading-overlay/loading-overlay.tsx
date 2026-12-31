'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';

const defaultLabels = { loading: 'Loading' };

export interface LoadingOverlayProps extends ComponentProps<'div'> {
  /** True while what is inside is being refreshed. */
  loading: boolean;
  /** What is loading, shown and read out, such as “Updating orders”. */
  label?: string;
  /**
   * Milliseconds to wait before showing anything, so a quick refresh does not
   * flash.
   * @default 200
   */
  delay?: number;
  /**
   * Once shown it stays at least this long, so it does not blink.
   * @default 400
   */
  minDuration?: number;
}

/** Covers a card, table or form that is refreshing. It keeps its size and cannot be used until it is done. */
function LoadingOverlay({
  loading,
  label,
  delay = 200,
  minDuration = 400,
  className,
  children,
  ...props
}: LoadingOverlayProps) {
  const labels = useLabels('loading-overlay', defaultLabels);
  const words = label ?? labels.loading;
  const [shown, setShown] = useState(false);
  // The spinner stays until the chip has faded, or the chip would shrink on its way out.
  const [spinning, setSpinning] = useState(false);
  if (shown && !spinning) setSpinning(true);
  const since = useRef(0);
  const content = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (loading === shown) return;
    const wait = loading ? delay : Math.max(0, minDuration - (performance.now() - since.current));
    const timer = setTimeout(() => {
      if (loading) since.current = performance.now();
      setShown(loading);
    }, wait);
    return () => clearTimeout(timer);
  }, [loading, shown, delay, minDuration]);

  useEffect(() => {
    if (shown) announce(words);
  }, [shown, words]);

  // What goes inert loses focus to the top of the page, so the chip holds it meanwhile.
  useLayoutEffect(() => {
    const box = content.current;
    if (!box) return;
    if (shown) {
      const active = document.activeElement;
      if (active instanceof HTMLElement && box.contains(active)) {
        back.current = active;
        chip.current?.focus({ preventScroll: true });
      }
      box.inert = true;
      return;
    }
    box.inert = false;
    const to = back.current;
    back.current = null;
    if (to && (document.activeElement === chip.current || document.activeElement === document.body)) {
      to.focus({ preventScroll: true });
      // The refresh may have replaced or disabled it. The region holds focus then, not the page.
      if (document.activeElement !== to) {
        box.tabIndex = -1;
        box.addEventListener('blur', () => box.removeAttribute('tabindex'), { once: true });
        box.focus({ preventScroll: true });
      }
    }
  }, [shown]);

  return (
    <div data-slot="loading-overlay" aria-busy={loading || undefined} className={cn('relative isolate min-w-0', className)} {...props}>
      {/* The content steps back and a loose piece steps forward. */}
      <div
        ref={content}
        data-slot="loading-overlay-content"
        data-covered={shown || undefined}
        className="sn-focus min-h-12 [transition:opacity_220ms_ease,scale_var(--spring-settle)] data-covered:scale-[0.985] data-covered:opacity-40 motion-reduce:scale-100! motion-reduce:[transition:opacity_220ms_ease]"
      >
        {children}
      </div>
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center">
        <div
          ref={chip}
          tabIndex={-1}
          data-slot="loading-overlay-status"
          data-shown={shown || undefined}
          onTransitionEnd={(event) => {
            if (!shown && event.target === event.currentTarget && event.propertyName === 'opacity') setSpinning(false);
          }}
          className="sn-focus invisible sticky top-4 bottom-4 flex max-w-[90%] scale-90 items-center gap-2 rounded-lg border border-transparent bg-popover px-3 py-2 text-sm font-medium text-popover-foreground opacity-0 shadow-md [transition:opacity_120ms_ease,scale_var(--spring-pop),visibility_0s_150ms] data-shown:visible data-shown:scale-100 data-shown:opacity-100 data-shown:[transition:opacity_140ms_ease,scale_var(--spring-loose),visibility_0s] motion-reduce:scale-100"
        >
          {spinning ? <Spinner label="" /> : null}
          <span className="min-w-0 wrap-anywhere">{words}</span>
        </div>
      </div>
    </div>
  );
}

export { LoadingOverlay };
