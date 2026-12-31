'use client';

import { PauseIcon, PlayIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ComponentProps, type FocusEvent } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { usePrefersReducedMotion } from '../../hooks/use-media-query.ts';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = { pause: 'Pause scrolling', play: 'Resume scrolling' };

/** How long it takes to come to a stop, or back up to speed. */
const RAMP = 450;

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

export interface MarqueeProps extends ComponentProps<'div'> {
  /**
   * How fast it moves, in pixels per second. Slow enough to read.
   * @default 40
   */
  speed?: number;
  /**
   * Moves towards the end of the line instead of the start.
   * @default false
   */
  reverse?: boolean;
  /** Whether the pause button is on, when you control it. */
  paused?: boolean;
  /**
   * Whether it starts paused when you do not control it.
   * @default false
   */
  defaultPaused?: boolean;
  /** Called when the pause button is pressed. */
  onPausedChange?: (paused: boolean) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
}

/**
 * A line of `MarqueeItem`s that moves slowly past, with a button that stops it.
 * It comes to rest under the pointer, and stands still with reduced motion.
 */
function Marquee({
  speed = 40,
  reverse = false,
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  labels: own,
  className,
  children,
  ...props
}: MarqueeProps) {
  const labels = useLabels('marquee', defaultLabels, own);
  const [paused, setPaused] = useControllableState({ value: pausedProp, defaultValue: defaultPaused, onChange: onPausedChange });
  const hydrated = useHydrated();
  const reduced = usePrefersReducedMotion();
  const moving = hydrated && !reduced;

  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const hovered = useRef(false);
  const focused = useRef(false);
  const stopped = useRef(paused);
  const frame = useRef(0);
  const [copies, setCopies] = useState(1);

  /** Brings the speed towards where it should be, softly unless told otherwise. */
  const steer = useCallback((at?: 'once') => {
    cancelAnimationFrame(frame.current);
    const run = animation.current;
    if (!run) return;
    const goal = stopped.current || hovered.current || focused.current ? 0 : 1;
    if (at === 'once') {
      run.playbackRate = goal;
      return;
    }
    const from = run.playbackRate;
    const began = performance.now();
    const step = (now: number): void => {
      const part = Math.min(1, Math.max(0, (now - began) / RAMP));
      run.playbackRate = from + (goal - from) * (1 - (1 - part) ** 3);
      if (part < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    stopped.current = paused;
    steer();
  }, [paused, steer]);

  useEffect(() => {
    const view = viewport.current;
    const strip = track.current;
    const list = strip?.firstElementChild;
    if (!moving || !view || !strip || !(list instanceof HTMLElement)) return;
    let length = 0;
    let visible = true;

    const run = (): void => {
      const gap = Number.parseFloat(getComputedStyle(strip).columnGap) || 0;
      const next = list.offsetWidth + gap;
      setCopies(Math.max(1, Math.ceil(view.offsetWidth / Math.max(1, next))));
      if (next === length) return;
      length = next;
      const old = animation.current;
      const progress = old?.effect?.getComputedTiming().progress ?? 0;
      old?.cancel();
      // One line further along in the reading direction, then it starts over unseen.
      const away = `${getComputedStyle(strip).direction === 'rtl' ? next : -next}px 0px`;
      const duration = (next / Math.max(1, speed)) * 1000;
      const started = strip.animate(
        { translate: reverse ? [away, '0px 0px'] : ['0px 0px', away] },
        { duration, iterations: Infinity },
      );
      started.currentTime = progress * duration;
      started.playbackRate = old?.playbackRate ?? (stopped.current ? 0 : 1);
      if (!visible) started.pause();
      animation.current = started;
      steer();
    };

    run();
    const size = new ResizeObserver(run);
    size.observe(view);
    size.observe(list);
    // Off screen there is nothing to see, so nothing moves.
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) animation.current?.play();
      else animation.current?.pause();
    });
    seen.observe(view);
    return () => {
      size.disconnect();
      seen.disconnect();
      cancelAnimationFrame(frame.current);
      animation.current?.cancel();
      animation.current = null;
    };
  }, [moving, speed, reverse, steer]);

  // The copies are only for the eye: they can be clicked but never reached by keyboard.
  useEffect(() => {
    for (const element of track.current?.querySelectorAll(`[data-ghost] :is(${FOCUSABLE})`) ?? []) {
      element.setAttribute('tabindex', '-1');
    }
  });

  /** Stops at once and slides the focused thing into view, so it does not leave while it is being read. */
  const show = (event: FocusEvent<HTMLDivElement>): void => {
    const run = animation.current;
    focused.current = true;
    steer('once');
    const view = viewport.current;
    const list = track.current?.firstElementChild;
    const duration = run?.effect?.getTiming().duration;
    if (!run || !view || !list || typeof duration !== 'number') return;
    const box = view.getBoundingClientRect();
    const item = event.target.getBoundingClientRect();
    if (item.left >= box.left && item.right <= box.right) return;
    const line = list.getBoundingClientRect();
    const rtl = getComputedStyle(view).direction === 'rtl';
    const offset = rtl ? line.right - item.right : item.left - line.left;
    const length = list.clientWidth + (Number.parseFloat(getComputedStyle(track.current as Element).columnGap) || 0);
    const part = Math.min(0.999, Math.max(0, (offset - 8) / length));
    run.currentTime = (reverse ? 1 - part : part) * duration;
  };

  const lists = moving ? copies : 0;

  return (
    <div
      role="group"
      data-slot="marquee"
      data-state={paused ? 'paused' : 'running'}
      className={cn('flex w-full min-w-0 items-center gap-2', className)}
      {...props}
    >
      {/* First in the order of the page, so it is the first thing Tab reaches. */}
      <Button
        data-slot="marquee-pause"
        variant="ghost"
        size="icon-sm"
        aria-label={paused ? labels.play : labels.pause}
        className="order-last motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        <Swap value={paused} effect="pop">
          {paused ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
        </Swap>
      </Button>
      <div
        ref={viewport}
        data-slot="marquee-viewport"
        className="min-w-0 flex-1 overflow-clip rounded-lg"
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          hovered.current = true;
          steer();
        }}
        onPointerLeave={() => {
          hovered.current = false;
          steer();
        }}
        onFocus={show}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget)) return;
          focused.current = false;
          steer();
        }}
      >
        <div ref={track} data-slot="marquee-track" className="flex w-max gap-(--cut,2px) motion-reduce:w-auto">
          <ul data-slot="marquee-list" className="flex shrink-0 items-stretch gap-(--cut,2px) motion-reduce:shrink motion-reduce:flex-wrap">
            {children}
          </ul>
          {Array.from({ length: lists }, (_, index) => (
            <ul
              key={index}
              aria-hidden="true"
              data-ghost=""
              className="flex shrink-0 items-stretch gap-(--cut,2px)"
              // A press must not move focus into something a screen reader cannot see.
              onMouseDown={(event) => event.preventDefault()}
            >
              {children}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface MarqueeItemProps extends ComponentProps<'li'> {}

/** One piece of the line. A piece with a link or button in it comes loose under the pointer. */
function MarqueeItem({ className, ...props }: MarqueeItemProps) {
  return (
    <li
      data-slot="marquee-item"
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-[var(--radius-cut)] border border-transparent bg-block px-4 py-2 text-sm whitespace-nowrap text-secondary-foreground',
        '[transition:border-radius_var(--spring-loose)] motion-reduce:transition-none',
        'has-[a:hover,button:hover]:rounded-[var(--radius-loose)] has-focus-visible:rounded-[var(--radius-loose)]',
        className,
      )}
      {...props}
    />
  );
}

export { Marquee, MarqueeItem };
