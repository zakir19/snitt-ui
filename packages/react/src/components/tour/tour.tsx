'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { isComposing, isEditable } from '../../lib/keys.ts';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { createSpotlight, type Spotlight } from './spotlight.ts';

const defaultLabels = {
  next: 'Next',
  back: 'Back',
  skip: 'Skip tour',
  done: 'Done',
  stepOf: 'Step {step} of {count}',
};

export type TourLabels = typeof defaultLabels;

/** A CSS selector, a ref, or a function that returns the element. */
export type TourTarget = string | RefObject<Element | null> | (() => Element | null);

export interface TourStepData {
  /**
   * What the step points at. A step whose target is not on the page, or is
   * hidden, is passed over. Leave it out for a step in the middle of the screen.
   */
  target?: TourTarget;
  /** Names the step. */
  title: ReactNode;
  /** A sentence or two under the title. */
  description?: ReactNode;
  /** Anything more, such as a picture or a link. */
  content?: ReactNode;
  /**
   * Which side of the target the card prefers. It flips when there is no room.
   * @default 'bottom'
   */
  side?: 'top' | 'bottom' | 'left' | 'right' | 'inline-start' | 'inline-end';
  /**
   * How the card lines up with the target.
   * @default 'center'
   */
  align?: 'start' | 'center' | 'end';
}

interface TourState {
  start: () => void;
  open: boolean;
}

const TourContext = createContext<TourState | null>(null);

function find(target: TourTarget): Element | null {
  let element: Element | null = null;
  if (typeof target === 'string') {
    try {
      element = document.querySelector(target);
    } catch {
      // A selector that cannot be read is a missing target, not a broken page.
    }
  } else if (typeof target === 'function') element = target();
  else element = target.current;
  return element && element.getClientRects().length > 0 ? element : null;
}

interface Shown {
  /** Position in `steps`. */
  index: number;
  element: Element | null;
  /** The steps whose targets are on the page. */
  list: number[];
}

const same = (a: Shown | null, b: Shown): boolean =>
  a !== null && a.index === b.index && a.element === b.element && a.list.join() === b.list.join();

const PHONE = '(max-width: 639px)';

/** Brings the target where it can be seen beside the card. */
function reveal(element: Element, card: number): void {
  const box = element.getBoundingClientRect();
  const phone = window.matchMedia(PHONE).matches;
  const floor = window.innerHeight - (phone ? card + 16 : 0);
  if (box.top >= 8 && box.bottom <= floor - 8 && box.left >= 0 && box.right <= window.innerWidth) return;
  const styled = element as HTMLElement | SVGElement;
  const margin = styled.style.scrollMarginTop;
  if (phone) styled.style.scrollMarginTop = '1rem';
  element.scrollIntoView({
    block: phone || box.height > window.innerHeight - 32 ? 'start' : 'center',
    inline: 'nearest',
    behavior: prefersReducedMotion() ? 'instant' : 'smooth',
  });
  styled.style.scrollMarginTop = margin;
}

export interface TourProps {
  /** The steps, in the order they are shown. */
  steps: TourStepData[];
  /** Whether it is running, when you hold that yourself. */
  open?: boolean;
  /**
   * Whether it runs from the start.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when it starts and when it closes, however it closes. */
  onOpenChange?: (open: boolean) => void;
  /** The step being shown, counted from 0, when you hold it yourself. */
  step?: number;
  /**
   * The step it starts on.
   * @default 0
   */
  defaultStep?: number;
  /** Called with each step the person moves to. */
  onStepChange?: (step: number) => void;
  /** Called when the person finishes the last step, not when they skip. */
  onFinish?: () => void;
  /**
   * Room between a target and the edge of the hole, in pixels.
   * @default 6
   */
  spacing?: number;
  /** Replaces the built-in texts. */
  labels?: Partial<TourLabels>;
  /** Classes for the card. */
  className?: string;
  /** Usually a `TourTrigger`. */
  children?: ReactNode;
}

/** Walks someone through a page, one element at a time. */
function Tour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onFinish,
  spacing = 6,
  labels: ownLabels,
  className,
  children,
}: TourProps) {
  const labels = useLabels('tour', defaultLabels, ownLabels);
  const locale = useLocale();
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [step, setStep] = useControllableState({ value: stepProp, defaultValue: defaultStep, onChange: onStepChange });
  const [shown, setShown] = useState<Shown | null>(null);
  /** Counts up when the target being shown leaves the page. */
  const [lost, setLost] = useState(0);
  const heading = useRef(1);
  const next = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const positioner = useRef<HTMLDivElement>(null);
  const spotlight = useRef<Spotlight | null>(null);
  const said = useRef<number | null>(null);

  useEffect(prepareAnnouncer, []);

  // The page is what says which targets exist, so this has to read it after it is drawn.
  useLayoutEffect(() => {
    if (!open) return;
    const found = steps.map((item) => (item.target ? find(item.target) : null));
    const list = steps.flatMap((item, at) => (!item.target || found[at] ? [at] : []));
    if (!list.length) {
      // oxlint-disable-next-line react/set-state-in-effect - only the page can say that there is nothing to show
      setShown(null);
      setOpen(false);
      return;
    }
    const ahead = list.find((at) => at >= step);
    const behind = list.findLast((at) => at <= step);
    const index = (heading.current > 0 ? (ahead ?? behind) : (behind ?? ahead)) ?? list[0]!;
    if (index !== step) setStep(index);
    const value = { index, element: found[index] ?? null, list };
    setShown((current) => (same(current, value) ? current : value));
  }, [open, step, steps, lost, setOpen, setStep]);

  const current = shown ? steps[shown.index] : undefined;
  const element = shown?.element ?? null;
  const visible = open && current !== undefined;
  const place = shown ? shown.list.indexOf(shown.index) : 0;
  const count = shown?.list.length ?? 0;
  const format = (value: number) => numberFormat(locale).format(value);
  const stepOf = labels.stepOf.replace('{step}', format(place + 1)).replace('{count}', format(count));
  const last = place >= count - 1;

  // The portal draws the hole a moment after the tour opens.
  const [hole, setHole] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (!hole) return;
    const made = createSpotlight(hole, spacing);
    spotlight.current = made;
    return () => {
      made.destroy();
      spotlight.current = null;
    };
  }, [hole, spacing]);

  // Scrolls to the target, then sends the hole and the card after it.
  const previous = useRef<Element | null | undefined>(undefined);
  useLayoutEffect(() => {
    if (!visible || !hole) {
      previous.current = undefined;
      return;
    }
    if (element) reveal(element, card.current?.offsetHeight ?? 200);
    spotlight.current?.aim(element);
    // The card glides between steps. While the page scrolls it must not lag behind.
    const mover = positioner.current;
    if (previous.current && element && mover) mover.dataset.gliding = '';
    previous.current = element;
    const timer = window.setTimeout(() => delete mover?.dataset.gliding, 600);
    return () => window.clearTimeout(timer);
  }, [visible, element, hole]);

  useEffect(() => {
    if (!visible || !element) return;
    const watch = new MutationObserver(() => {
      if (element.isConnected && element.getClientRects().length > 0) spotlight.current?.wake();
      else setLost((value) => value + 1);
    });
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    return () => watch.disconnect();
  }, [visible, element]);

  // Focus stays on the button that was pressed, so a new step has to be said.
  useEffect(() => {
    if (!visible || !shown) {
      said.current = null;
      return;
    }
    if (said.current !== null && said.current !== shown.index) {
      const text = [...(words.current?.querySelectorAll('[data-slot^=tour-]') ?? [])].map((part) => part.textContent);
      announce([stepOf, ...text].join('. ').replaceAll('..', '.'));
    }
    said.current = shown.index;
  }, [visible, shown, stepOf]);

  const move = useCallback(
    (by: 1 | -1) => {
      if (!shown) return;
      const to = shown.list[shown.list.indexOf(shown.index) + by];
      if (to === undefined) return;
      heading.current = by;
      // Back is about to leave, so focus moves to the button that stays.
      if (by < 0 && shown.list.indexOf(to) === 0) next.current?.focus({ preventScroll: true });
      setStep(to);
    },
    [shown, setStep],
  );

  const start = useCallback(() => {
    heading.current = 1;
    setStep(0);
    setOpen(true);
  }, [setOpen, setStep]);

  const state = useMemo(() => ({ start, open }), [start, open]);

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || isComposing(event) || isEditable(event.target)) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = event.currentTarget.matches(':dir(rtl)');
    const by = event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 1 : event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    move(by);
  };

  // The hole opens back out to the whole screen on the way out.
  useLayoutEffect(() => {
    if (!open) spotlight.current?.release();
  }, [open]);

  return (
    <TourContext value={state}>
      {children}
      <PopoverPrimitive.Root
        open={visible}
        modal="trap-focus"
        onOpenChange={(value, details) => {
          if (value) return;
          // A stray press on the dimmed page must not throw the tour away.
          if (details.reason === 'outside-press' || details.reason === 'focus-out') details.cancel();
          else setOpen(false);
        }}
        onOpenChangeComplete={(value) => {
          if (!value) setShown(null);
        }}
      >
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Backdrop data-slot="tour-backdrop" className="sn-fade fixed inset-0 z-50 overflow-hidden">
            <div
              ref={setHole}
              data-slot="tour-spotlight"
              // The page's own coordinates, so these two are physical on purpose.
              className="pointer-events-none absolute top-0 left-0 rounded-xl border border-transparent shadow-[0_0_0_2px_var(--background),0_0_0_200vmax_var(--overlay,oklch(0_0_0/0.5))] data-empty:border-0 data-empty:shadow-[0_0_0_200vmax_var(--overlay,oklch(0_0_0/0.5))] forced-colors:border-2 forced-colors:border-[Highlight] forced-colors:data-empty:border-0" // lint-ok: logical - measured from getBoundingClientRect
            />
          </PopoverPrimitive.Backdrop>
          <PopoverPrimitive.Positioner
            ref={positioner}
            data-slot="tour-positioner"
            anchor={element ?? (typeof document === 'undefined' ? null : document.body)}
            side={current?.side ?? 'bottom'}
            align={current?.align ?? 'center'}
            sideOffset={spacing + 10}
            collisionPadding={8}
            // With no room above or below, beside the target beats off the screen.
            collisionAvoidance={{ side: 'flip', align: 'shift', fallbackAxisSide: 'end' }}
            data-placement={element ? 'anchored' : 'center'}
            data-dock="bottom"
            className={cn(
              'z-50 outline-none data-gliding:[transition:transform_var(--spring-settle),top_var(--spring-settle),left_var(--spring-settle)] motion-reduce:data-gliding:transition-none', // lint-ok: outline - the positioner is never focused
              'data-[placement=center]:fixed! data-[placement=center]:inset-0! data-[placement=center]:m-auto! data-[placement=center]:size-fit! data-[placement=center]:transform-none!',
              // On a phone the card is docked to an edge, out of the way of what it points at.
              'max-sm:data-[placement=anchored]:fixed! max-sm:data-[placement=anchored]:inset-x-2! max-sm:data-[placement=anchored]:top-auto! max-sm:data-[placement=anchored]:bottom-2! max-sm:data-[placement=anchored]:transform-none!',
              'max-sm:data-[placement=anchored]:data-[dock=top]:top-2! max-sm:data-[placement=anchored]:data-[dock=top]:bottom-auto!',
            )}
          >
            <PopoverPrimitive.Popup
              ref={card}
              data-slot="tour-content"
              initialFocus={next}
              onKeyDown={keys}
              className={cn(
                'sn-pop flex max-h-[calc(100dvh-1rem)] w-80 max-w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-xl border border-transparent bg-popover p-4 text-sm text-popover-foreground shadow-xl outline-none max-sm:w-full max-sm:max-w-none sm:max-h-[max(14rem,var(--available-height))]', // lint-ok: outline - focus goes to a button inside
                className,
              )}
            >
              {count > 1 ? (
                <div data-slot="tour-progress" className="mb-3 flex items-center gap-3">
                  <div aria-hidden="true" className="sn-cut-x h-1 min-w-0 flex-1 [--cut-radius:1px]">
                    {shown?.list.map((at, position) => (
                      <span key={at} className="relative min-w-0 flex-1 overflow-hidden rounded-full border border-transparent bg-muted">
                        <span
                          data-filled={position <= place ? '' : undefined}
                          className="absolute inset-0 origin-left scale-x-0 bg-foreground [transition:scale_var(--spring-move)] data-filled:scale-x-100 motion-reduce:transition-none rtl:origin-right forced-colors:bg-[CanvasText]"
                        />
                      </span>
                    ))}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{stepOf}</span>
                </div>
              ) : null}
              <AutoHeight>
                <div ref={words} key={shown?.index} className="grid gap-1.5 pb-4 [transition:opacity_160ms_ease-out,translate_var(--spring-move)] starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0">
                  <PopoverPrimitive.Title data-slot="tour-title" className="text-base leading-6 font-semibold text-balance wrap-anywhere">
                    {current?.title}
                  </PopoverPrimitive.Title>
                  {current?.description ? (
                    <PopoverPrimitive.Description data-slot="tour-description" className="leading-5 text-pretty text-muted-foreground wrap-anywhere">
                      {current.description}
                    </PopoverPrimitive.Description>
                  ) : null}
                  {current?.content}
                </div>
              </AutoHeight>
              <div data-slot="tour-actions" className="flex flex-wrap items-center justify-end gap-2">
                {last ? null : (
                  <PopoverPrimitive.Close
                    data-slot="tour-skip"
                    render={<Button variant="ghost" size="sm" className="me-auto -ms-2 text-muted-foreground" />}
                  >
                    {labels.skip}
                  </PopoverPrimitive.Close>
                )}
                {place > 0 ? (
                  <Button data-slot="tour-back" variant="secondary" size="sm" onClick={() => move(-1)}>
                    {labels.back}
                  </Button>
                ) : null}
                <Button
                  ref={next}
                  data-slot="tour-next"
                  size="sm"
                  onClick={() => {
                    if (!last) return move(1);
                    onFinish?.();
                    setOpen(false);
                  }}
                >
                  {last ? labels.done : labels.next}
                </Button>
              </div>
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </TourContext>
  );
}

export interface TourTriggerProps extends Omit<ButtonPrimitive.Props, 'className'> {
  className?: string;
}

/** Starts the tour from the first step. Give it your own button with `render`. */
function TourTrigger({ className, onClick, ...props }: TourTriggerProps) {
  const state = use(TourContext);
  if (!state) throw new Error('TourTrigger must be inside <Tour>.');
  return (
    <ButtonPrimitive
      data-slot="tour-trigger"
      aria-haspopup="dialog"
      aria-expanded={state.open}
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) state.start();
      }}
      {...props}
    />
  );
}

export { Tour, TourTrigger };
