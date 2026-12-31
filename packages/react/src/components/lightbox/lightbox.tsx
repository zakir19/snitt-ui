'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { ChevronLeftIcon, ChevronRightIcon, ImageOffIcon, XIcon, ZoomInIcon, ZoomOutIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { motion, spring, travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { cover, FULL_CLIP, placeAt, type Frame } from './flight.ts';
import { createGestures, MAX_ZOOM, type Gestures } from './gestures.ts';

const defaultLabels = {
  viewer: 'Picture viewer',
  close: 'Close',
  previous: 'Previous picture',
  next: 'Next picture',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  position: '{index} of {count}',
  loading: 'Loading the picture',
  error: 'This picture could not be loaded.',
};

export type LightboxLabels = typeof defaultLabels;

interface Picture {
  src: string;
  alt: string;
  caption?: ReactNode;
  thumbnail?: string;
  width?: number;
  height?: number;
}

interface Item extends Picture {
  element: HTMLElement;
}

/** The triggers on the page, in the order they are read. */
function createStore() {
  const items = new Map<HTMLElement, Item>();
  const listeners = new Set<() => void>();
  const none: Item[] = [];
  let sorted: Item[] | null = null;
  const changed = () => {
    sorted = null;
    for (const listener of listeners) listener();
  };
  return {
    add(item: Item): () => void {
      items.set(item.element, item);
      changed();
      return () => {
        items.delete(item.element);
        changed();
      };
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read(): Item[] {
      sorted ??= [...items.values()].sort((a, b) =>
        a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
      return sorted;
    },
    empty: (): Item[] => none,
  };
}

type Store = ReturnType<typeof createStore>;

interface LightboxState {
  store: Store;
  open: boolean;
  setOpen: (open: boolean) => void;
  index: number;
  setIndex: (index: number) => void;
  labels: LightboxLabels;
}

const LightboxContext = createContext<LightboxState | null>(null);

function useLightbox(): LightboxState {
  const state = use(LightboxContext);
  if (!state) throw new Error('Lightbox parts must be inside <Lightbox>.');
  return state;
}

/** Going back is quicker than coming out, and does not bounce. */
const AWAY = { bounce: 0, duration: 300 };

const thumbnailOf = (item: Item): HTMLElement =>
  item.element.querySelector<HTMLElement>('img, [data-slot=lightbox-thumbnail]') ?? item.element;

export interface LightboxProps {
  /** Whether the viewer is open, when you hold that yourself. */
  open?: boolean;
  /**
   * Whether it is open from the start.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when it opens and closes. */
  onOpenChange?: (open: boolean) => void;
  /** The picture in front, counted from 0, when you hold it yourself. */
  index?: number;
  /**
   * The picture it starts on when it opens without a thumbnail being pressed.
   * @default 0
   */
  defaultIndex?: number;
  /** Called with each picture the person moves to. */
  onIndexChange?: (index: number) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<LightboxLabels>;
  /** The thumbnails, and one `LightboxContent`. */
  children: ReactNode;
}

/** A gallery whose thumbnails open into the picture. */
function Lightbox({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  labels: ownLabels,
  children,
}: LightboxProps) {
  const labels = useLabels('lightbox', defaultLabels, ownLabels);
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [index, setIndex] = useControllableState({ value: indexProp, defaultValue: defaultIndex, onChange: onIndexChange });
  const [store] = useState(createStore);
  const state = useMemo(
    () => ({ store, open, setOpen, index, setIndex, labels }),
    [store, open, setOpen, index, setIndex, labels],
  );
  return (
    <LightboxContext value={state}>
      <DialogPrimitive.Root open={open} onOpenChange={(next) => setOpen(next)}>
        {children}
      </DialogPrimitive.Root>
    </LightboxContext>
  );
}

/** Thumbnails as one block, cut apart. Change the columns with a class. */
function LightboxGallery({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="lightbox-gallery"
      className={cn('grid grid-cols-3 gap-(--cut,2px) overflow-clip rounded-xl', className)}
      {...props}
    />
  );
}

export interface LightboxTriggerProps
  extends Omit<DialogPrimitive.Trigger.Props, 'className' | 'children' | 'width' | 'height'> {
  /** The full picture. */
  src: string;
  /** Says what is in the picture. */
  alt: string;
  /** A line under the picture in the viewer. */
  caption?: ReactNode;
  /** A smaller file for the gallery. The full picture is used without it. */
  thumbnail?: string;
  /** The full picture's width in pixels. With `height`, its shape is known before it loads. */
  width?: number;
  /** The full picture's height in pixels. */
  height?: number;
  /** What to show instead of the thumbnail. Give it a name people can hear. */
  children?: ReactNode;
  className?: string;
}

/** One picture in the gallery. */
function LightboxTrigger({
  src,
  alt,
  caption,
  thumbnail,
  width,
  height,
  children,
  className,
  onClick,
  ref,
  ...props
}: LightboxTriggerProps) {
  const { store, setIndex } = useLightbox();
  const [element, setElement] = useState<HTMLElement | null>(null);
  const merged = useMemo(() => mergeRefs<HTMLElement>(setElement, ref), [ref]);

  useLayoutEffect(() => {
    if (element) return store.add({ element, src, alt, caption, thumbnail, width, height });
  }, [store, element, src, alt, caption, thumbnail, width, height]);

  return (
    <DialogPrimitive.Trigger
      data-slot="lightbox-trigger"
      ref={merged}
      className={cn(
        'sn-press sn-focus-inset relative block aspect-square w-full min-w-0 cursor-zoom-in overflow-hidden rounded-[3px] border border-transparent bg-muted',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        const at = store.read().findIndex((item) => item.element === event.currentTarget);
        if (at >= 0) setIndex(at);
      }}
      {...props}
    >
      {children ?? <img src={thumbnail ?? src} alt={alt} loading="lazy" draggable={false} className="size-full object-cover" />}
    </DialogPrimitive.Trigger>
  );
}

/** The shape known before the full picture has arrived. */
function shapeOf(item: Item): number {
  if (item.width && item.height) return item.width / item.height;
  const image = item.element.querySelector('img');
  return image?.naturalWidth ? image.naturalWidth / image.naturalHeight : 1.5;
}

function Slide({ item, offset, labels }: { item: Item; offset: number; labels: LightboxLabels }) {
  const [natural, setNatural] = useState<number>();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const ratio = item.width && item.height ? item.width / item.height : (natural ?? shapeOf(item));

  const read = (image: HTMLImageElement) => {
    setStatus('loaded');
    if (image.naturalWidth) setNatural(image.naturalWidth / image.naturalHeight);
  };
  const preview = item.thumbnail ?? item.element.querySelector('img')?.currentSrc;

  return (
    <div
      data-slot="lightbox-slide"
      data-current={offset === 0 ? '' : undefined}
      inert={offset !== 0}
      aria-hidden={offset !== 0 || undefined}
      className="absolute inset-y-0 w-full [container-type:size]"
      style={{ insetInlineStart: `calc(${offset} * (100% + 2rem))` }}
    >
      <div
        data-slot="lightbox-zoom"
        className="grid size-full place-items-center data-gliding:[transition:translate_var(--spring-move),scale_var(--spring-move)] motion-reduce:data-gliding:transition-none"
      >
        <div
          data-slot="lightbox-picture"
          className="relative overflow-hidden"
          style={{ width: `min(100cqw, ${100 * ratio}cqh)`, aspectRatio: ratio }}
        >
          {status !== 'error' && preview && preview !== item.src && status === 'loading' ? (
            <img src={preview} alt="" aria-hidden="true" className="absolute inset-0 size-full object-cover" />
          ) : null}
          {status === 'error' ? (
            <div
              data-slot="lightbox-error"
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl border border-transparent bg-muted p-4 text-center text-muted-foreground"
            >
              <ImageOffIcon aria-hidden="true" className="size-6" />
              <span>{labels.error}</span>
              <span className="sr-only">{item.alt}</span>
            </div>
          ) : (
            <img
              ref={(image) => {
                if (image?.complete && image.naturalWidth) read(image);
              }}
              src={item.src}
              alt={item.alt}
              draggable={false}
              onLoad={(event) => read(event.currentTarget)}
              onError={() => setStatus('error')}
              className="relative size-full object-contain select-none"
            />
          )}
          {status === 'loading' && offset === 0 ? (
            <span className="absolute inset-0 grid place-items-center opacity-100 transition-opacity delay-300 starting:opacity-0">
              <Spinner label={labels.loading} />
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Stage, strip and controls. It lives only while the viewer is open or closing. */
function Viewer({ items }: { items: Item[] }) {
  const { open, setOpen, index: asked, setIndex, labels } = useLightbox();
  const locale = useLocale();
  const count = items.length;
  const index = Math.max(0, Math.min(count - 1, asked));
  const item = items[index]!;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const gestures = useRef<Gestures | null>(null);
  const [zoom, setZoom] = useState(1);
  /** Where the strip has to start from once the next picture is in front. */
  const slide = useRef<{ from: number; velocity: number } | null>(null);
  const flown = useRef(false);
  const said = useRef(index);
  const format = (value: number) => numberFormat(locale).format(value);
  const position = labels.position.replace('{index}', format(index + 1)).replace('{count}', format(count));

  useEffect(prepareAnnouncer, []);

  const pull = (amount: number) => {
    const popup = root.current?.parentElement;
    popup?.style.setProperty('--pull', `${amount}`);
    popup?.toggleAttribute('data-pulling', amount > 0 && stage.current?.hasAttribute('data-dragging'));
  };

  const step = (by: -1 | 0 | 1, offset: number, velocity: number, glide: boolean) => {
    const strip = track.current;
    const box = stage.current;
    if (!strip || !box) return;
    const to = index + by;
    if (by === 0 || to < 0 || to >= count) {
      strip.style.translate = '';
      travel(strip, 'translate', [offset, 0], { velocity: [velocity, 0] });
      return;
    }
    gestures.current?.reset();
    // The picture that was beside this one now takes the middle.
    const width = (box.clientWidth + 32) * (box.matches(':dir(rtl)') ? -1 : 1);
    slide.current = glide ? { from: offset + by * width, velocity } : null;
    if (!glide) {
      for (const running of strip.getAnimations()) running.cancel();
      strip.style.translate = '';
    }
    setIndex(to);
  };

  // What the gestures call has to see the picture that is in front now.
  const latest = useRef({ step, pull, index, count });
  useLayoutEffect(() => {
    latest.current = { step, pull, index, count };
  });

  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const made = createGestures(box, {
      layer: () => box.querySelector<HTMLElement>('[data-current] > [data-slot=lightbox-zoom]'),
      track: () => track.current,
      room: () => ({ before: latest.current.index > 0, after: latest.current.index < latest.current.count - 1 }),
      onStep: (by, offset, velocity) => latest.current.step(by, offset, velocity, true),
      onDismiss: () => setOpen(false),
      onPull: (amount) => latest.current.pull(amount),
      onZoom: (scale) => setZoom(Math.round(scale * 100) / 100),
    });
    gestures.current = made;
    return () => made.destroy();
  }, [setOpen]);

  useLayoutEffect(() => {
    const strip = track.current;
    const pending = slide.current;
    slide.current = null;
    if (!strip || !pending) return;
    strip.style.translate = '';
    for (const running of strip.getAnimations()) running.cancel();
    travel(strip, 'translate', [pending.from, 0], { velocity: [pending.velocity, 0] });
  }, [index]);

  useEffect(() => {
    if (said.current === index) return;
    said.current = index;
    announce(`${position}. ${item.alt}`);
  }, [index, position, item.alt]);

  // The thumbnail of the picture in front is empty while the picture is out of it.
  useLayoutEffect(() => {
    const thumbnail = thumbnailOf(item);
    thumbnail.style.opacity = '0';
    return () => {
      thumbnail.style.opacity = '';
    };
  }, [item]);

  // Out of the thumbnail on the way in, back into it on the way out, and it can
  // turn round halfway.
  useLayoutEffect(() => {
    const popup = root.current?.parentElement;
    const picture = root.current?.querySelector<HTMLElement>('[data-current] [data-slot=lightbox-picture]');
    if (!popup || !picture) return;
    const first = !flown.current;
    flown.current = true;
    const now = picture.getBoundingClientRect();
    const clip = getComputedStyle(picture).clipPath;
    for (const running of picture.getAnimations()) running.cancel();
    if (!first) {
      gestures.current?.reset();
      if (open) latest.current.pull(0);
    }
    const thumbnail = thumbnailOf(item);
    if (!open) thumbnail.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const base = picture.getBoundingClientRect();
    const small = () =>
      cover(base, thumbnail.getBoundingClientRect(), Number.parseFloat(getComputedStyle(item.element).borderTopLeftRadius) || 0);
    const whole: Frame = { translate: '0px 0px', scale: '1', clipPath: FULL_CLIP };
    const from = first ? small() : { ...placeAt(base, now), clipPath: clip === 'none' ? FULL_CLIP : clip };
    const to = open ? whole : small();
    const flight = motion(
      picture,
      { translate: [from.translate, to.translate], scale: [from.scale, to.scale], clipPath: [from.clipPath, to.clipPath] },
      { spring: open ? 'settle' : AWAY, fill: 'both' },
    );
    if (open) void flight?.finished.then(() => flight.cancel()).catch(() => undefined);
    // Keeps the window on the page until the picture has landed.
    else popup.animate?.({ opacity: [1, 1] }, { duration: flight ? spring(AWAY).duration * 0.85 : 1 });
    // `item` is read, not watched: stepping to another picture is not a flight.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const zoomed = zoom > 1.001;

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = event.currentTarget.matches(':dir(rtl)');
    const arrows: Record<string, [number, number]> = {
      ArrowLeft: [80, 0],
      ArrowRight: [-80, 0],
      ArrowUp: [0, 80],
      ArrowDown: [0, -80],
    };
    const arrow = arrows[event.key];
    if (arrow && gestures.current?.panBy(...arrow)) {
      event.preventDefault();
      return;
    }
    const to = {
      [rtl ? 'ArrowLeft' : 'ArrowRight']: index + 1,
      [rtl ? 'ArrowRight' : 'ArrowLeft']: index - 1,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      if (to >= 0 && to < count && to !== index) {
        gestures.current?.reset();
        slide.current = null;
        setIndex(to);
      }
      return;
    }
    if (event.key === '+' || event.key === '=') gestures.current?.zoomBy(1.5);
    else if (event.key === '-') gestures.current?.zoomBy(1 / 1.5);
    else if (event.key === '0') gestures.current?.zoomBy(0);
    else return;
    event.preventDefault();
  };

  const chrome =
    'relative z-10 flex shrink-0 items-center gap-3 p-3 opacity-[calc(1-var(--pull,0)*3)] transition-opacity duration-200 group-data-ending-style/lightbox:opacity-0 group-data-ending-style/lightbox:duration-100 group-data-pulling/lightbox:transition-none group-data-starting-style/lightbox:opacity-0';
  const arrowButton = (by: 1 | -1) => (
    <Button
      data-slot={by > 0 ? 'lightbox-next' : 'lightbox-previous'}
      variant="secondary"
      size="icon"
      aria-label={by > 0 ? labels.next : labels.previous}
      focusableWhenDisabled
      disabled={by > 0 ? index >= count - 1 : index <= 0}
      // A click slides, a key is there at once.
      onClick={(event) => step(by, 0, 0, event.detail > 0)}
      className={cn('rtl:[&_svg]:-scale-x-100', count < 2 && 'invisible')}
    >
      {by > 0 ? <ChevronRightIcon aria-hidden="true" /> : <ChevronLeftIcon aria-hidden="true" />}
    </Button>
  );

  return (
    <div ref={root} onKeyDown={keys} className="flex min-h-0 flex-1 flex-col">
      <div
        data-slot="lightbox-backdrop"
        aria-hidden="true"
        className="absolute inset-0 bg-background opacity-[calc(1-var(--pull,0))] transition-opacity duration-200 group-data-ending-style/lightbox:opacity-0 group-data-pulling/lightbox:transition-none group-data-starting-style/lightbox:opacity-0"
      />
      <div data-slot="lightbox-toolbar" className={cn(chrome, 'justify-between')}>
        <span data-slot="lightbox-counter" className="ps-1 text-sm text-muted-foreground tabular-nums">
          {count > 1 ? position : null}
        </span>
        <div className="flex items-center gap-2">
          <div className="sn-cut-x">
            <Button
              data-slot="lightbox-zoom-out"
              variant="secondary"
              size="icon"
              aria-label={labels.zoomOut}
              focusableWhenDisabled
              disabled={!zoomed}
              onClick={() => gestures.current?.zoomBy(1 / 1.6)}
            >
              <ZoomOutIcon aria-hidden="true" />
            </Button>
            <Button
              data-slot="lightbox-zoom-in"
              variant="secondary"
              size="icon"
              aria-label={labels.zoomIn}
              focusableWhenDisabled
              disabled={zoom >= MAX_ZOOM - 0.01}
              onClick={() => gestures.current?.zoomBy(1.6)}
            >
              <ZoomInIcon aria-hidden="true" />
            </Button>
          </div>
          <DialogPrimitive.Close data-slot="lightbox-close" render={<Button variant="secondary" size="icon" aria-label={labels.close} />}>
            <XIcon aria-hidden="true" />
          </DialogPrimitive.Close>
        </div>
      </div>
      <div
        ref={stage}
        data-slot="lightbox-stage"
        data-zoomed={zoomed ? '' : undefined}
        className="relative min-h-0 flex-1 cursor-zoom-in touch-none overflow-clip data-dragging:cursor-grabbing data-zoomed:cursor-grab"
      >
        <div ref={track} data-slot="lightbox-track" className="absolute inset-y-0 inset-x-3">
          {items.map((entry, at) =>
            // The neighbours are drawn too, so they are loaded before they are asked for.
            Math.abs(at - index) <= 1 ? <Slide key={entry.src + at} item={entry} offset={at - index} labels={labels} /> : null,
          )}
        </div>
      </div>
      <div data-slot="lightbox-footer" className={chrome}>
        {arrowButton(-1)}
        <p data-slot="lightbox-caption" className="line-clamp-3 min-h-5 min-w-0 flex-1 text-center text-sm text-pretty wrap-anywhere">
          {item.caption}
        </p>
        {arrowButton(1)}
      </div>
    </div>
  );
}

export interface LightboxContentProps extends Omit<DialogPrimitive.Popup.Props, 'className' | 'children'> {
  className?: string;
}

/** The viewer over the page. */
function LightboxContent({ className, ...props }: LightboxContentProps) {
  const { store, open, index, labels } = useLightbox();
  const items = useSyncExternalStore(store.subscribe, store.read, store.empty);
  const close = useRef<HTMLElement | null>(null);
  if (!items.length) return null;
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Popup
        data-slot="lightbox-content"
        ref={(popup) => {
          close.current = popup?.querySelector<HTMLElement>('[data-slot=lightbox-close]') ?? null;
        }}
        initialFocus={close}
        finalFocus={() => items[Math.min(index, items.length - 1)]?.element ?? true}
        className={cn(
          'group/lightbox fixed inset-0 z-50 flex h-dvh flex-col overflow-clip pb-[env(safe-area-inset-bottom)] text-sm text-foreground outline-none data-ending-style:pointer-events-none motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:opacity-0', // lint-ok: outline - focus lands on a button inside
          className,
        )}
        {...props}
      >
        <DialogPrimitive.Title className="sr-only">{labels.viewer}</DialogPrimitive.Title>
        {open || items[index] ? <Viewer items={items} /> : null}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

export { Lightbox, LightboxContent, LightboxGallery, LightboxTrigger };
