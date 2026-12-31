'use client';

import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from 'lucide-react';
import {
  Children,
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { usePrefersReducedMotion } from '../../hooks/use-media-query.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { nearest, project, VelocityTracker } from '../../lib/gesture.ts';
import { numberFormat } from '../../lib/intl.ts';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = {
  carousel: 'carousel',
  slide: 'slide',
  slideOf: '{index} of {count}',
  previous: 'Previous slide',
  next: 'Next slide',
  goTo: 'Go to slide {index}',
  dots: 'Choose a slide',
  pause: 'Stop the slideshow',
  play: 'Start the slideshow',
};

export type CarouselLabels = typeof defaultLabels;
export type CarouselOrientation = 'horizontal' | 'vertical';

interface CarouselState {
  orientation: CarouselOrientation;
  labels: CarouselLabels;
  index: number;
  /** How many places the track can rest at. With several slides in view it is fewer than the slides. */
  stops: number;
  total: number;
  setTotal: (total: number) => void;
  viewport: RefObject<HTMLDivElement | null>;
  id: string;
  autoplay: boolean;
  playing: boolean;
  setPlaying: (playing: boolean) => void;
  /** Goes to a slide because the person asked, and says where it went. */
  goTo: (index: number) => void;
  format: (template: string, index: number) => string;
}

const CarouselContext = createContext<CarouselState | null>(null);

function useCarousel(): CarouselState {
  const state = use(CarouselContext);
  if (!state) throw new Error('Carousel parts must be inside <Carousel>.');
  return state;
}

/** How far the track has to travel for each slide to line up with its start. */
function distances(viewport: HTMLElement, orientation: CarouselOrientation): number[] {
  const box = viewport.getBoundingClientRect();
  const rtl = viewport.matches(':dir(rtl)');
  const vertical = orientation === 'vertical';
  const scrolled = Math.abs(vertical ? viewport.scrollTop : viewport.scrollLeft);
  const most = vertical ? viewport.scrollHeight - viewport.clientHeight : viewport.scrollWidth - viewport.clientWidth;
  return [...viewport.querySelectorAll<HTMLElement>(':scope > [data-slot=carousel-item]')].map((item) => {
    const own = item.getBoundingClientRect();
    const offset = vertical ? own.top - box.top : rtl ? box.right - own.right : own.left - box.left;
    // The last slides can never reach the start, so they share the last resting place.
    return Math.round(Math.max(0, Math.min(most, scrolled + offset)));
  });
}

/** The places the track can rest, each once. */
function restingPlaces(all: readonly number[]): number[] {
  const places: number[] = [];
  for (const value of all) {
    const last = places.at(-1);
    if (last === undefined || value - last > 24) places.push(value);
    // Places a few pixels apart are one place, and it is the further one.
    else places[places.length - 1] = value;
  }
  return places;
}

function scrollTrack(viewport: HTMLElement, orientation: CarouselOrientation, to: number, smooth: boolean): void {
  const behavior = smooth && !prefersReducedMotion() ? 'smooth' : 'instant';
  if (orientation === 'vertical') viewport.scrollTo({ top: to, behavior });
  else viewport.scrollTo({ left: viewport.matches(':dir(rtl)') ? -to : to, behavior });
}

export interface CarouselProps extends Omit<ComponentProps<'div'>, 'onChange'> {
  /**
   * Which way the slides run.
   * @default 'horizontal'
   */
  orientation?: CarouselOrientation;
  /** The slide at the start of the view, when you hold it yourself. */
  index?: number;
  /**
   * The slide it starts on.
   * @default 0
   */
  defaultIndex?: number;
  /** Called when another slide comes to the start of the view. */
  onIndexChange?: (index: number) => void;
  /**
   * Moves on by itself after this many milliseconds. It waits under the pointer
   * and while focus is inside, and does not start for people who asked for less
   * motion. `CarouselDots` then carries the pause button.
   */
  autoplay?: number;
  /** Replaces the built-in texts. */
  labels?: Partial<CarouselLabels>;
}

/** Slides you can swipe, scroll or step through. Name it with `aria-label`. */
function Carousel({
  orientation = 'horizontal',
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  autoplay,
  labels: ownLabels,
  className,
  children,
  ...props
}: CarouselProps) {
  const labels = useLabels('carousel', defaultLabels, ownLabels);
  const locale = useLocale();
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useControllableState({ value: indexProp, defaultValue: defaultIndex, onChange: onIndexChange });
  const [total, setTotal] = useState(0);
  const [measured, setMeasured] = useState<number>();
  const [wanted, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const reduced = usePrefersReducedMotion();
  const playing = Boolean(autoplay) && wanted && !reduced;
  const stops = measured ?? total;
  /** Where the track was last seen, to tell a change from outside from its own scrolling. */
  const seen = useRef(defaultIndex);
  /** While a jump is under way the slides it passes are not reported. */
  const heading = useRef<number | null>(null);

  const format = useCallback(
    (template: string, at: number) =>
      template.replace('{index}', numberFormat(locale).format(at + 1)).replace('{count}', numberFormat(locale).format(total)),
    [locale, total],
  );

  const move = useCallback(
    (next: number, smooth: boolean) => {
      const track = viewport.current;
      if (!track) return;
      const places = restingPlaces(distances(track, orientation));
      const to = Math.max(0, Math.min(places.length - 1, next));
      seen.current = to;
      heading.current = places[to] ?? 0;
      scrollTrack(track, orientation, places[to] ?? 0, smooth);
      setIndex(to);
    },
    [orientation, setIndex],
  );

  useEffect(prepareAnnouncer, []);

  useEffect(() => {
    const track = viewport.current;
    if (!track) return;
    let frame = 0;
    const read = () => {
      const places = restingPlaces(distances(track, orientation));
      setMeasured(places.length);
      const at = Math.abs(orientation === 'vertical' ? track.scrollTop : track.scrollLeft);
      if (heading.current !== null) {
        if (Math.abs(at - heading.current) > 2) return;
        heading.current = null;
      }
      const current = places.indexOf(nearest(at, places));
      if (current < 0 || current === seen.current) return;
      seen.current = current;
      setIndex(current);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    // A finger or wheel on the track takes over from any jump.
    const take = () => {
      heading.current = null;
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('pointerdown', take, { passive: true });
    track.addEventListener('wheel', take, { passive: true });
    const size = new ResizeObserver(onScroll);
    size.observe(track);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('pointerdown', take);
      track.removeEventListener('wheel', take);
    };
  }, [orientation, setIndex, total]);

  // A new index from outside, or the first one, moves the track to it.
  const arrived = useRef(false);
  useEffect(() => {
    if (!total) return;
    if (!arrived.current) {
      arrived.current = true;
      if (index > 0) move(index, false);
    } else if (index !== seen.current) move(index, true);
  }, [index, total, move]);

  // Slides out of view cannot be reached by Tab or read out.
  useEffect(() => {
    const track = viewport.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.toggleAttribute('inert', entry.intersectionRatio < 0.5);
      },
      { root: track, threshold: [0, 0.5, 1] },
    );
    for (const item of track.querySelectorAll(':scope > [data-slot=carousel-item]')) observer.observe(item);
    return () => observer.disconnect();
  }, [total]);

  useEffect(() => {
    if (!autoplay || !playing || held || stops < 2) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) move((index + 1) % stops, true);
    }, autoplay);
    return () => window.clearTimeout(timer);
  }, [autoplay, playing, held, stops, index, move]);

  const state = useMemo<CarouselState>(
    () => ({
      orientation,
      labels,
      index,
      stops,
      total,
      setTotal,
      viewport,
      id,
      autoplay: Boolean(autoplay),
      playing,
      setPlaying,
      goTo: (next) => {
        const to = Math.max(0, Math.min(stops - 1, next));
        move(to, true);
        announce(format(labels.slideOf, to));
      },
      format,
    }),
    [orientation, labels, index, stops, total, id, autoplay, playing, move, format],
  );

  return (
    <CarouselContext value={state}>
      <div
        data-slot="carousel"
        data-orientation={orientation}
        role="region"
        aria-roledescription={labels.carousel}
        className={cn('relative flex w-full min-w-0 flex-col gap-3', className)}
        {...props}
        onPointerEnter={(event) => {
          props.onPointerEnter?.(event);
          if (event.pointerType === 'mouse') setHeld(true);
        }}
        onPointerLeave={(event) => {
          props.onPointerLeave?.(event);
          setHeld(false);
        }}
        onFocus={(event) => {
          props.onFocus?.(event);
          // Pressing the play button must not hold the show it just started.
          if (!(event.target as Element).closest('[data-slot=carousel-play]')) setHeld(true);
        }}
        onBlur={(event) => {
          props.onBlur?.(event);
          if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
        }}
      >
        {children}
      </div>
    </CarouselContext>
  );
}

const ItemContext = createContext(0);

export interface CarouselContentProps extends ComponentProps<'div'> {}

/** The track. It scrolls natively and snaps, and can be dragged with a mouse. */
function CarouselContent({ className, children, onKeyDown, onPointerDown, ...props }: CarouselContentProps) {
  const { orientation, viewport, setTotal, id, goTo, index, stops } = useCarousel();
  const slides = Children.toArray(children);
  const resnap = useRef(0);
  const vertical = orientation === 'vertical';

  useEffect(() => setTotal(slides.length), [setTotal, slides.length]);

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    const rtl = event.currentTarget.matches(':dir(rtl)');
    const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    const to = { [forward]: index + 1, [back]: index - 1, Home: 0, End: stops - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    goTo(to);
  };

  /** A mouse has no swipe, so it can take hold of the track and throw it. */
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    const track = event.currentTarget;
    if (event.defaultPrevented || event.pointerType !== 'mouse' || event.button !== 0) return;
    if ((event.target as Element).closest('input, textarea, select, [data-no-drag]')) return;
    const axis = vertical ? 'clientY' : 'clientX';
    const sign = !vertical && track.matches(':dir(rtl)') ? -1 : 1;
    const start = event[axis];
    const from = Math.abs(vertical ? track.scrollTop : track.scrollLeft);
    const speed = new VelocityTracker();
    let at = from;
    let moved = false;
    const onMove = (next: globalThis.PointerEvent) => {
      const by = next[axis] - start;
      if (!moved && Math.abs(by) < 5) return;
      moved = true;
      window.clearTimeout(resnap.current);
      track.dataset.dragging = '';
      at = from - by * sign;
      speed.add(at);
      if (vertical) track.scrollTop = at;
      else track.scrollLeft = at * sign;
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (!moved) return;
      const places = restingPlaces(distances(track, orientation));
      const current = Math.abs(vertical ? track.scrollTop : track.scrollLeft);
      const target = nearest(project(current, speed.read(), 0.99), places);
      scrollTrack(track, orientation, target, true);
      // Snapping comes back once the glide is over, or it would cut it short.
      resnap.current = window.setTimeout(() => delete track.dataset.dragging, 500);
      // The press that ends a drag is not a click on what is in the slide.
      const stop = (click: Event) => {
        click.preventDefault();
        click.stopPropagation();
      };
      track.addEventListener('click', stop, { capture: true, once: true });
      window.setTimeout(() => track.removeEventListener('click', stop, { capture: true }), 0);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      ref={viewport}
      id={`${id}-track`}
      data-slot="carousel-content"
      // The track takes focus so arrows can turn the slides.
      tabIndex={0}
      onKeyDown={keys}
      onPointerDown={drag}
      className={cn(
        'sn-focus flex min-h-0 min-w-0 gap-(--carousel-gap,--spacing(2)) overscroll-contain rounded-2xl [scrollbar-width:none] data-dragging:cursor-grabbing data-dragging:snap-none! data-dragging:select-none [&::-webkit-scrollbar]:hidden',
        vertical ? 'h-72 snap-y snap-mandatory flex-col overflow-y-auto' : 'snap-x snap-mandatory overflow-x-auto',
        className,
      )}
      {...props}
    >
      {slides.map((slide, at) => (
        // The position in the track is what a slide is called.
        <ItemContext key={(slide as { key?: string }).key ?? at} value={at}>
          {slide}
        </ItemContext>
      ))}
    </div>
  );
}

export interface CarouselItemProps extends ComponentProps<'div'> {}

/**
 * One slide. It fills the view. Give it `basis-1/3` and the like for several at
 * once. The slide in front is round, the ones beside it are cut tight.
 */
function CarouselItem({ className, ...props }: CarouselItemProps) {
  const { labels, format, index, stops, total } = useCarousel();
  const at = use(ItemContext);
  // With several in view, the last stop stands for all the slides after it too.
  const current = at === index || (index === stops - 1 && at > index && at < total);
  return (
    <div
      data-slot="carousel-item"
      role="group"
      aria-roledescription={labels.slide}
      aria-label={format(labels.slideOf, at)}
      data-current={current ? '' : undefined}
      className={cn(
        'min-h-0 min-w-0 shrink-0 grow-0 basis-full snap-start overflow-clip rounded-md border border-transparent bg-card bg-clip-padding text-card-foreground [transition:border-radius_var(--spring-loose)] data-current:rounded-2xl motion-reduce:transition-none forced-colors:border-[CanvasText]',
        className,
      )}
      {...props}
    />
  );
}

export interface CarouselButtonProps extends ButtonProps {}

function Step({ to, label, name, children, className, onClick, ...props }: ButtonProps & { to: -1 | 1; label: string; name: string }) {
  const { index, stops, goTo, id, orientation } = useCarousel();
  const spent = to < 0 ? index <= 0 : index >= stops - 1;
  return (
    <Button
      data-slot={name}
      variant="outline"
      size="icon-sm"
      aria-label={label}
      aria-controls={`${id}-track`}
      // Still focusable at the end, so focus does not fall to the top of the page.
      focusableWhenDisabled
      disabled={spent}
      onClick={(event) => {
        onClick?.(event);
        goTo(index + to);
      }}
      className={cn('rounded-full', orientation === 'vertical' ? '[&_svg]:rotate-90' : 'rtl:[&_svg]:-scale-x-100', className)}
      {...props}
    >
      {children}
    </Button>
  );
}

/** Goes one slide back. */
function CarouselPrevious({ children, ...props }: CarouselButtonProps) {
  const { labels } = useCarousel();
  return (
    <Step to={-1} name="carousel-previous" label={labels.previous} {...props}>
      {children ?? <ChevronLeftIcon aria-hidden="true" />}
    </Step>
  );
}

/** Goes one slide on. */
function CarouselNext({ children, ...props }: CarouselButtonProps) {
  const { labels } = useCarousel();
  return (
    <Step to={1} name="carousel-next" label={labels.next} {...props}>
      {children ?? <ChevronRightIcon aria-hidden="true" />}
    </Step>
  );
}

/** Stops and starts a carousel that moves by itself. */
function CarouselPlayPause({ className, onClick, ...props }: CarouselButtonProps) {
  const { labels, playing, setPlaying } = useCarousel();
  return (
    <Button
      data-slot="carousel-play"
      variant="ghost"
      size="icon-xs"
      aria-label={playing ? labels.pause : labels.play}
      className={cn('rounded-full', className)}
      onClick={(event) => {
        onClick?.(event);
        setPlaying(!playing);
      }}
      {...props}
    >
      <Swap effect="pop" value={playing ? 'pause' : 'play'}>
        {playing ? <PauseIcon aria-hidden="true" className="fill-current" /> : <PlayIcon aria-hidden="true" className="fill-current" />}
      </Swap>
    </Button>
  );
}

export interface CarouselDotsProps extends ComponentProps<'div'> {}

/** A dot for each place to stop. The current one stretches into a bar. */
function CarouselDots({ className, ...props }: CarouselDotsProps) {
  const { labels, stops, index, goTo, id, autoplay, format } = useCarousel();
  return (
    <div data-slot="carousel-dots" className={cn('flex min-h-6 flex-wrap items-center justify-center gap-1', className)} {...props}>
      {autoplay ? <CarouselPlayPause /> : null}
      {stops > 1 ? (
        <div role="group" aria-label={labels.dots} className="relative isolate flex flex-wrap justify-center">
          {Array.from({ length: stops }, (_, at) => (
            <button
              key={at}
              type="button"
              aria-label={format(labels.goTo, at)}
              aria-current={at === index}
              aria-controls={`${id}-track`}
              onClick={() => goTo(at)}
              className="sn-focus grid h-6 w-6 cursor-pointer place-items-center rounded-full before:size-1.5 before:rounded-full before:bg-input before:transition-opacity aria-[current=true]:before:opacity-0 forced-colors:before:bg-[CanvasText] forced-colors:before:forced-color-adjust-none forced-colors:aria-[current=true]:before:w-4 forced-colors:aria-[current=true]:before:bg-[Highlight] forced-colors:aria-[current=true]:before:opacity-100"
            />
          ))}
          <Glider match="[aria-current=true]" className="mx-1 my-2.25 rounded-full" />
        </div>
      ) : null}
    </div>
  );
}

export interface CarouselThumbnailsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Draws the small picture of one slide. */
  children: (index: number) => ReactNode;
}

/** A strip of small pictures to jump with. The one in view comes loose. */
function CarouselThumbnails({ className, children, ...props }: CarouselThumbnailsProps) {
  const { labels, total, stops, index, goTo, id, format } = useCarousel();
  return (
    <div data-slot="carousel-thumbnails" role="group" aria-label={labels.dots} className={cn('sn-cut-x sn-split-x max-w-full self-center overflow-x-auto p-1', className)} {...props}>
      {Array.from({ length: total }, (_, at) => {
        const current = at === Math.min(index, stops - 1);
        return (
          <button
            key={at}
            type="button"
            aria-current={current}
            aria-controls={`${id}-track`}
            data-selected={current ? '' : undefined}
            onClick={() => goTo(at)}
            className="sn-focus-inset sn-press relative size-14 shrink-0 cursor-pointer overflow-clip rounded-lg border-2 border-transparent bg-muted text-xs data-selected:border-foreground data-selected:sn-loose"
          >
            {/* A name that starts with the action and keeps whatever the picture says. */}
            <span className="sr-only">{format(labels.goTo, at)} </span>
            {children(at)}
          </button>
        );
      })}
    </div>
  );
}

export {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPlayPause,
  CarouselPrevious,
  CarouselThumbnails,
};
