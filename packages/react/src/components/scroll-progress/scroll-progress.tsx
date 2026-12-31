'use client';

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
} from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = defineLabels({
  progress: 'Reading progress',
  sections: 'Sections',
  position: '{current} of {count}',
});

export interface ScrollProgressSection {
  /** The `id` of the element that starts the section, usually its heading or a `<section>`. */
  id: string;
  /** Names the piece of the bar, and shows in `ScrollProgressLabel`. */
  title: string;
}

interface ScrollProgressContextValue {
  sections: readonly ScrollProgressSection[];
  current: number;
  labels: typeof defaultLabels;
  jump: (event: MouseEvent<HTMLAnchorElement>, index: number) => void;
}

const ScrollProgressContext = createContext<ScrollProgressContextValue | null>(null);

function useScrollProgress(): ScrollProgressContextValue {
  const context = use(ScrollProgressContext);
  if (!context) throw new Error('Scroll progress parts have to be inside a ScrollProgress.');
  return context;
}

function scrollerOf(element: Element): HTMLElement {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    if (node !== document.documentElement && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return (document.scrollingElement ?? document.documentElement) as HTMLElement;
}

/**
 * The scroll positions where each piece starts, and the one where the last is
 * full. A section starts when its top reaches the top of the view. The last ones
 * cannot get that far, so they share what is left of the scroll.
 */
function boundaries(targets: readonly Element[], scroller: HTMLElement, whole: boolean): number[] {
  const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  const isPage = scroller === document.scrollingElement;
  const viewTop = isPage ? 0 : scroller.getBoundingClientRect().top + scroller.clientTop;
  const padding = Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0;
  const tops = targets.map((target) => target.getBoundingClientRect().top - viewTop + scroller.scrollTop - padding);
  if (whole) return [0, max];
  const last = targets.at(-1);
  const bottom = last ? last.getBoundingClientRect().bottom - viewTop + scroller.scrollTop : max;
  const end = Math.max(0, Math.min(max, bottom - scroller.clientHeight));
  // Every piece keeps at least this much scrolling, or it could never fill.
  const share = Math.min(80, end / targets.length);
  const marks = tops.map((top, index) => Math.max(0, Math.min(top, end - (targets.length - index) * share)));
  return [...marks, end];
}

const fraction = (value: number, from: number, to: number): number =>
  to <= from ? (value >= to ? 1 : 0) : Math.min(1, Math.max(0, (value - from) / (to - from)));

type ScrollTimelineType = new (options: { source: Element; axis: 'block' }) => AnimationTimeline;

export interface ScrollProgressProps extends ComponentProps<'div'> {
  /**
   * The sections of what is being read, in order. The bar is cut into one piece
   * for each, sized by how much there is to read. Without them it is one piece.
   */
  sections?: readonly ScrollProgressSection[];
  /**
   * The `id` of the element being read, when there are no `sections`. Without
   * either it follows the whole page.
   */
  target?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
}

/** How far through something you have read, tied exactly to the scroll. */
function ScrollProgress({
  sections,
  target,
  labels: own,
  className,
  children,
  ref,
  ...props
}: ScrollProgressProps) {
  const labels = useLabels('scroll-progress', defaultLabels, own);
  const root = useRef<HTMLDivElement | null>(null);
  const [current, setCurrent] = useState(0);
  const ids = sections?.length ? sections.map((section) => section.id).join(' ') : (target ?? '');
  const count = sections?.length ?? 0;
  const list = sections ?? [];

  useEffect(() => {
    const own = root.current;
    if (!own) return;
    const found = ids
      .split(' ')
      .map((id) => (id ? document.getElementById(id) : null))
      .filter((element) => element !== null);
    const first = found[0];
    if (ids && !first) return;
    const scroller = first ? scrollerOf(first) : ((document.scrollingElement ?? document.documentElement) as HTMLElement);
    const whole = !first;
    const source: HTMLElement | Window = scroller === document.scrollingElement ? window : scroller;
    const Timeline = (window as unknown as { ScrollTimeline?: ScrollTimelineType }).ScrollTimeline;
    let marks: number[] = [0, 0];
    let animations: Animation[] = [];
    let frame = 0;
    // The timeline is only tied on once something has scrolled. At the top there is
    // nothing to draw, and an animation that waits on a scroll never finishes,
    // which keeps tools that wait for the page to come to rest waiting.
    let scrolled = false;

    const fills = (): HTMLElement[] => [...own.querySelectorAll<HTMLElement>('[data-slot=scroll-progress-fill]')];

    const update = (): void => {
      const at = scroller.scrollTop;
      const max = scroller.scrollHeight - scroller.clientHeight;
      const end = marks.at(-1) ?? 0;
      // Nothing to scroll means everything is on screen already.
      const done = max <= 0;
      if (!animations.length) {
        fills().forEach((fill, index) => {
          fill.style.scale = `${done ? 1 : fraction(at, marks[index] ?? 0, marks[index + 1] ?? end)} 1`;
        });
      }
      let next = 0;
      for (let index = 0; index < count; index++) if (at >= (marks[index] ?? 0) - 1) next = index;
      setCurrent(done || at >= end - 1 ? Math.max(0, count - 1) : next);
      const bar = own.querySelector('[role=progressbar]');
      bar?.setAttribute('aria-valuenow', String(Math.round(100 * (done ? 1 : fraction(at, marks[0] ?? 0, end)))));
    };

    const measure = (): void => {
      marks = boundaries(found, scroller, whole);
      // Starting at the top of the first section, not the top of the page.
      if (!count && first) {
        const [start = 0, end = 0] = boundaries(found, scroller, false);
        marks = [Math.min(start, end), end];
      }
      for (const animation of animations) animation.cancel();
      animations = [];
      const max = scroller.scrollHeight - scroller.clientHeight;
      const bars = fills();
      bars.forEach((fill, index) => {
        const piece = fill.closest<HTMLElement>('[data-slot=scroll-progress-segment]');
        const length = (marks[index + 1] ?? 0) - (marks[index] ?? 0);
        if (piece && count) piece.style.flexGrow = String(Math.max(1, length));
        scrolled ||= scroller.scrollTop > 0;
        if (!Timeline || max <= 0 || !scrolled) return;
        const from = Math.min(1, (marks[index] ?? 0) / max);
        const to = Math.min(1, Math.max(from, (marks[index + 1] ?? max) / max));
        fill.style.scale = '';
        animations.push(
          fill.animate(
            [
              { scale: '0 1', offset: 0 },
              { scale: '0 1', offset: from },
              { scale: '1 1', offset: to },
              { scale: '1 1', offset: 1 },
            ],
            { fill: 'both', timeline: new Timeline({ source: scroller, axis: 'block' }) },
          ),
        );
      });
      update();
    };

    const scroll = (): void => {
      if (!scrolled) return measure();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    let again = 0;
    const resized = (): void => {
      cancelAnimationFrame(again);
      again = requestAnimationFrame(measure);
    };

    measure();
    source.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', resized);
    const size = new ResizeObserver(resized);
    size.observe(scroller);
    for (const element of scroller === document.scrollingElement ? [document.body, ...found] : [...scroller.children, ...found]) {
      size.observe(element);
    }
    return () => {
      source.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', resized);
      size.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(again);
      for (const animation of animations) animation.cancel();
    };
  }, [ids, count]);

  const context: ScrollProgressContextValue = {
    sections: list,
    current: Math.min(current, Math.max(0, count - 1)),
    labels,
    jump: (event, index) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const id = list[index]?.id;
      const element = id ? document.getElementById(id) : null;
      if (!element) return;
      event.preventDefault();
      // Reading and the Tab key carry on from the section, as after any anchor.
      if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
      element.focus({ preventScroll: true });
      element.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      history.replaceState(history.state, '', `#${id}`);
    },
  };

  const setRef = useMemo(() => mergeRefs(root, ref), [ref]);

  return (
    <ScrollProgressContext value={context}>
      <div ref={setRef} data-slot="scroll-progress" className={cn('flex w-full min-w-0 flex-col', className)} {...props}>
        {children ?? <ScrollProgressTrack />}
      </div>
    </ScrollProgressContext>
  );
}

// The fill starts empty. It grows from the side you start reading on.
const fillClass =
  'absolute inset-0 origin-left bg-foreground [scale:0_1] rtl:origin-right forced-colors:bg-[CanvasText] forced-colors:forced-color-adjust-none';

export interface ScrollProgressTrackProps extends ComponentProps<'div'> {}

/** The bar. With sections, every piece is a link to its section. */
function ScrollProgressTrack({ className, ...props }: ScrollProgressTrackProps) {
  const { sections, current, labels, jump } = useScrollProgress();

  if (!sections.length) {
    return (
      <div
        role="progressbar"
        aria-label={labels.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        data-slot="scroll-progress-track"
        className={cn('relative h-1.5 w-full overflow-hidden rounded-full border border-transparent bg-secondary', className)}
        {...props}
      >
        <span data-slot="scroll-progress-segment" className="absolute inset-0">
          <span data-slot="scroll-progress-fill" className={fillClass} />
        </span>
      </div>
    );
  }

  return (
    <nav aria-label={labels.sections} data-slot="scroll-progress-track" className={cn('w-full min-w-0', className)} {...props}>
      <ol className="flex w-full gap-(--cut,2px)">
        {sections.map((section, index) => (
          <li key={section.id} data-slot="scroll-progress-segment" className="group/piece flex min-w-3 grow basis-0">
            {/* Taller than the bar, so there is something to press. */}
            <a
              href={`#${section.id}`}
              aria-label={section.title}
              title={section.title}
              aria-current={index === current ? 'location' : undefined}
              onClick={(event) => jump(event, index)}
              className="sn-focus relative flex h-6 w-full cursor-pointer items-center rounded-sm pointer-coarse:h-11"
            >
              <span
                className={cn(
                  'relative h-2.5 w-full overflow-hidden border border-transparent bg-secondary',
                  // A contrast theme keeps the outline, so the piece cannot be clipped: it is shorter instead.
                  'forced-colors:h-2 forced-colors:border-[CanvasText] forced-colors:[clip-path:none]!',
                  // The cut: tight at the gap, round at the two ends of the bar.
                  '[border-radius:var(--radius-cut)] group-first/piece:rounded-s-full group-last/piece:rounded-e-full',
                  '[clip-path:inset(2px_0_round_var(--radius-cut))] group-first/piece:[clip-path:inset(2px_0_round_3px_var(--radius-cut)_var(--radius-cut)_3px)] group-last/piece:[clip-path:inset(2px_0_round_var(--radius-cut)_3px_3px_var(--radius-cut))]',
                  'rtl:group-first/piece:[clip-path:inset(2px_0_round_var(--radius-cut)_3px_3px_var(--radius-cut))] rtl:group-last/piece:[clip-path:inset(2px_0_round_3px_var(--radius-cut)_var(--radius-cut)_3px)]',
                  '[transition:clip-path_var(--spring-loose),border-radius_var(--spring-loose)] motion-reduce:transition-none',
                  // The section you are in comes loose: full height and round all over.
                  index === current &&
                    'rounded-full [clip-path:inset(0_round_5px)]! group-first/piece:rounded-full group-last/piece:rounded-full forced-colors:h-3',
                )}
              >
                <span data-slot="scroll-progress-fill" className={fillClass} />
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export interface ScrollProgressLabelProps extends ComponentProps<'div'> {}

/** The name of the section you are in, and where it comes in the whole. */
function ScrollProgressLabel({ className, ...props }: ScrollProgressLabelProps) {
  const { sections, current, labels } = useScrollProgress();
  const locale = useLocale();
  const section = sections[current];
  if (!section) return null;
  return (
    <div
      data-slot="scroll-progress-label"
      className={cn('flex min-w-0 items-baseline justify-between gap-3 text-sm', className)}
      {...props}
    >
      <Swap value={section.id} className="min-w-0 flex-1 *:min-w-0">
        <span className="truncate font-medium">{section.title}</span>
      </Swap>
      <span className="shrink-0 text-muted-foreground tabular-nums">
        <bdi>{fillLabel(locale, labels.position, { current: current + 1, count: sections.length })}</bdi>
      </span>
    </div>
  );
}

export { ScrollProgress, ScrollProgressLabel, ScrollProgressTrack };
