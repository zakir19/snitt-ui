'use client';

import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { cva } from 'class-variance-authority';
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { runSpring, rubberBand, project, VelocityTracker, type SpringRun } from '../../lib/gesture.ts';
import { motion, prefersReducedMotion, type SpringSettings } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

export type SegmentedControlSize = 'sm' | 'default' | 'lg';

const itemVariants = cva(
  'inline-flex min-w-0 flex-1 items-center justify-center border border-transparent font-medium whitespace-nowrap select-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=\'size-\'])]:size-4',
  {
    variants: {
      size: {
        sm: 'h-8 min-w-8 gap-1.5 px-2.5 text-sm',
        default: 'h-9 min-w-9 gap-2 px-3.5 text-sm',
        lg: 'h-11 min-w-11 gap-2 px-4 text-base',
      } satisfies Record<SegmentedControlSize, string>,
    },
  },
);

// Truncation sits on the words: `overflow: hidden` on the option would also clip
// the block behind it, which reaches over its border.
const label = (children: ReactNode): ReactNode =>
  typeof children === 'string' ? <span className="min-w-0 truncate">{children}</span> : children;

interface SegmentedControlContextValue {
  size: SegmentedControlSize;
  /** True in the inked copy that lies over the options. */
  ink: boolean;
}

const SegmentedControlContext = createContext<SegmentedControlContextValue>({ size: 'default', ink: false });

// The edge in front arrives first and the one behind catches up.
const LEADING: SpringSettings = { bounce: 0.14, duration: 280 };
const TRAILING: SpringSettings = { bounce: 0.14, duration: 400 };
/** How far a pointer travels before a press on the piece becomes a drag. */
const SLOP = 4;
/** A throw slows down quickly: the piece is small and its track is short. */
const FRICTION = 0.99;

interface Segment {
  element: HTMLElement;
  left: number;
  right: number;
}

interface Piece {
  /** Where the checked option is, or nothing is checked. */
  settle: (animate: boolean, velocity?: number) => void;
  drag: (left: number) => void;
  release: (velocity: number) => void;
  press: (pressed: boolean) => void;
  left: () => number;
  destroy: () => void;
}

/**
 * The inked piece. Its two edges are numbers that springs and fingers move; each
 * frame they become a clip on the inked copy of the options. Between options it
 * squares up like the cuts it is crossing, and on arrival it comes loose again.
 */
function createPiece(root: HTMLElement, ink: HTMLElement): Piece {
  const edges = { left: 0, right: 0 };
  const goals = { left: 0, right: 0 };
  const speeds = { left: new VelocityTracker(), right: new VelocityTracker() };
  let runs: SpringRun[] = [];
  let placed = false;
  let pressed = false;

  const segments = (): Segment[] =>
    [...root.querySelectorAll<HTMLElement>(':scope > [data-slot="segmented-control-item"]')].map((element) => ({
      element,
      left: element.offsetLeft,
      right: element.offsetLeft + element.offsetWidth,
    }));

  const checked = (): Segment | undefined => segments().find(({ element }) => element.querySelector('[data-checked]'));

  const paint = (): void => {
    const all = segments();
    const width = edges.right - edges.left;
    if (!all.length || width <= 0) return;
    const off = Math.min(...all.map((segment) => Math.abs(segment.left - edges.left) + Math.abs(segment.right - edges.right)));
    const travelled = Math.min(1, off / (width * 0.6));
    // The loose corner is twice the theme's radius, as `sn-loose` has it.
    const token = getComputedStyle(root).getPropertyValue('--radius');
    const loose = (parseFloat(token) || 0.625) * (token.includes('px') ? 2 : 32);
    const radius = loose + (4 - loose) * travelled;
    const inset = pressed ? 1.5 : 0;
    ink.style.clipPath = `inset(${inset}px ${root.clientWidth - edges.right + inset}px ${inset}px ${edges.left + inset}px round ${radius}px)`;
    for (const { element, left, right } of all) {
      const covered = Math.max(0, Math.min(right, edges.right) - Math.max(left, edges.left)) / (right - left || 1);
      element.style.setProperty('--under', String(Math.max(0, 1 - covered * 1.02)));
    }
  };

  const stop = (): void => {
    for (const run of runs) run.stop();
    runs = [];
  };

  const jump = (left: number, right: number): void => {
    stop();
    edges.left = goals.left = left;
    edges.right = goals.right = right;
    paint();
  };

  const slide = (left: number, right: number, velocity: number | undefined): void => {
    if (goals.left === left && goals.right === right && runs.length) return;
    const forward = left + right > edges.left + edges.right;
    const carried = { left: velocity ?? speeds.left.read(), right: velocity ?? speeds.right.read() };
    stop();
    goals.left = left;
    goals.right = right;
    runs = (['left', 'right'] as const).map((edge) => {
      const leads = (edge === 'right') === forward;
      return runSpring({
        from: edges[edge],
        to: goals[edge],
        velocity: carried[edge],
        spring: leads ? LEADING : TRAILING,
        onUpdate: (value) => {
          edges[edge] = value;
          speeds[edge].add(value);
          paint();
        },
      });
    });
  };

  return {
    settle(animate, velocity) {
      const target = checked();
      if (!target || target.right <= target.left) {
        stop();
        placed = false;
        ink.removeAttribute('data-on');
        for (const { element } of segments()) element.style.removeProperty('--under');
        return;
      }
      ink.setAttribute('data-on', '');
      if (!placed || !animate || prefersReducedMotion()) {
        const moved = placed && Math.abs(goals.left - target.left) > 1;
        placed = true;
        jump(target.left, target.right);
        if (moved && animate) motion(ink, { opacity: [0.4, 1] }, { duration: 120 });
        return;
      }
      slide(target.left, target.right, velocity);
    },
    drag(position) {
      const all = segments();
      const first = all[0];
      const last = all.at(-1);
      if (!first || !last) return;
      stop();
      const width = edges.right - edges.left;
      // In a right-to-left row the first option is the one on the right.
      const min = Math.min(first.left, last.left);
      const max = Math.max(first.right, last.right) - width;
      edges.left = rubberBand(position, min, max, width);
      edges.right = edges.left + width;
      goals.left = goals.right = Number.NaN;
      speeds.left.add(edges.left);
      speeds.right.add(edges.right);
      paint();
    },
    release(velocity) {
      const all = segments().filter(({ element }) => !element.querySelector('[data-disabled]'));
      const landing = project(edges.left, velocity, FRICTION) + (edges.right - edges.left) / 2;
      const target = all.reduce<Segment | undefined>(
        (best, segment) =>
          !best || Math.abs((segment.left + segment.right) / 2 - landing) < Math.abs((best.left + best.right) / 2 - landing)
            ? segment
            : best,
        undefined,
      );
      const radio = target?.element.querySelector<HTMLElement>('[role="radio"]');
      // Clicking the radio is what a tap would do, so every callback and form hears it.
      if (radio && !radio.hasAttribute('data-checked')) radio.click();
      // Refused, read-only or unchanged: it springs back to what is checked.
      requestAnimationFrame(() => this.settle(true, velocity));
    },
    press(next) {
      pressed = next;
      paint();
    },
    left: () => edges.left,
    destroy: stop,
  };
}

export interface SegmentedControlProps extends Omit<RadioGroupPrimitive.Props<string>, 'className' | 'value'> {
  /** The chosen option. `null` while nobody has chosen yet. */
  value?: string | null;
  /**
   * Height of every option.
   * @default 'default'
   */
  size?: SegmentedControlSize;
  className?: string;
}

/**
 * One choice out of a few, as a form value. The inked piece slides to it, and
 * can be dragged there. Give it `className="w-full"` to fill its row.
 */
function SegmentedControl({
  size = 'default',
  className,
  children,
  disabled,
  readOnly,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ref,
  value,
  defaultValue,
  onValueChange,
  ...props
}: SegmentedControlProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const piece = useRef<Piece | null>(null);
  /** Arrow keys are used many times in a row, so what they do is there at once. */
  const byKey = useRef(false);
  const gesture = useRef<{ id: number; x: number; left: number; dragging: boolean; tracker: VelocityTracker } | null>(null);
  // Held here, because a form that is reset has to be able to put it back.
  const [own, setOwn] = useState<string | null | undefined>(defaultValue);
  const initial = useRef(defaultValue);
  const context = useMemo(() => ({ size, ink: false }), [size]);
  const inked = useMemo(() => ({ size, ink: true }), [size]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const ink = inkRef.current;
    if (!root || !ink) return;
    const current = createPiece(root, ink);
    piece.current = current;
    current.settle(false);
    // From here on the options leave the ink to the piece.
    root.setAttribute('data-gliding', '');
    const changes = new MutationObserver(() => {
      if (!gesture.current?.dragging) current.settle(!byKey.current);
    });
    changes.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-checked'] });
    const sizes = new ResizeObserver(() => current.settle(false));
    sizes.observe(root);
    for (const child of root.children) if (child !== ink) sizes.observe(child);
    return () => {
      root.removeAttribute('data-gliding');
      changes.disconnect();
      sizes.disconnect();
      current.destroy();
    };
  }, []);

  useEffect(() => {
    const form = rootRef.current?.querySelector('input')?.form;
    if (!form) return;
    const restore = (event: Event): void => {
      if (!event.defaultPrevented) setOwn(initial.current);
    };
    form.addEventListener('reset', restore);
    return () => form.removeEventListener('reset', restore);
  }, []);

  type Pointer = Parameters<NonNullable<SegmentedControlProps['onPointerDown']>>[0];

  const down = (event: Pointer): void => {
    onPointerDown?.(event);
    byKey.current = false;
    if (event.defaultPrevented || disabled || readOnly || !event.isPrimary || event.button !== 0) return;
    const item = (event.target as Element).closest('[data-slot="segmented-control-item"]');
    if (!item?.querySelector('[data-checked]') || !piece.current) return;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      left: piece.current.left(),
      dragging: false,
      tracker: new VelocityTracker(),
    };
    piece.current.press(true);
  };

  const move = (event: Pointer): void => {
    onPointerMove?.(event);
    const state = gesture.current;
    if (!state || state.id !== event.pointerId) return;
    const distance = event.clientX - state.x;
    if (!state.dragging) {
      if (Math.abs(distance) < SLOP) return;
      state.dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.setAttribute('data-dragging', '');
    }
    state.tracker.add(event.clientX);
    piece.current?.drag(state.left + distance);
  };

  const end = (event: PointerEvent<HTMLDivElement>, cancelled: boolean): void => {
    const state = gesture.current;
    if (!state || state.id !== event.pointerId) return;
    gesture.current = null;
    event.currentTarget.removeAttribute('data-dragging');
    piece.current?.press(false);
    if (!state.dragging) return;
    if (cancelled) piece.current?.settle(true);
    else piece.current?.release(state.tracker.read());
  };

  return (
    <SegmentedControlContext value={context}>
      <RadioGroupPrimitive
        ref={refs}
        // `null` rather than nothing, so it stays controlled when nothing is chosen.
        value={value !== undefined ? value : (own ?? null)}
        onValueChange={(next, details) => {
          // It is only ever `null` coming in: what is reported is an option that was chosen.
          onValueChange?.(next as string, details);
          if (!details.isCanceled) setOwn(next);
        }}
        data-slot="segmented-control"
        disabled={disabled}
        readOnly={readOnly}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          byKey.current = true;
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          end(event, false);
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          end(event, true);
        }}
        className={cn(
          'sn-cut-x group/segmented relative isolate grid w-fit max-w-full touch-pan-y auto-cols-fr grid-flow-col [--give:0px]!',
          'data-disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {children}
        <div
          ref={inkRef}
          data-slot="glider"
          aria-hidden="true"
          inert
          className="pointer-events-none absolute inset-0 z-2 grid rounded-lg auto-cols-fr grid-flow-col gap-[var(--cut,2px)] bg-foreground text-background opacity-0 data-on:opacity-100 forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]"
        >
          <SegmentedControlContext value={inked}>{children}</SegmentedControlContext>
        </div>
      </RadioGroupPrimitive>
    </SegmentedControlContext>
  );
}

export interface SegmentedControlItemProps extends Omit<RadioPrimitive.Root.Props<string>, 'className' | 'value'> {
  /** What the control reports, and submits, when this one is chosen. */
  value: string;
  className?: string;
}

/** One option. Without visible text it needs an `aria-label`. */
function SegmentedControlItem({ className, children, ...props }: SegmentedControlItemProps) {
  const { size, ink } = use(SegmentedControlContext);

  if (ink) {
    return (
      <span data-slot="segmented-control-ink" className={cn(itemVariants({ size }), className)}>
        {label(children)}
      </span>
    );
  }

  return (
    <span data-slot="segmented-control-item" className="relative flex min-w-0 rounded-lg">
      <RadioPrimitive.Root
        nativeButton
        render={<button type="button" />}
        className={cn(
          itemVariants({ size }),
          'sn-focus sn-target relative isolate cursor-pointer rounded-[inherit] text-secondary-foreground',
          'data-disabled:cursor-not-allowed data-disabled:text-muted-foreground',
          // The block is a layer of its own, so it can clear out from under the loose piece.
          'before:absolute before:-inset-px before:-z-1 before:rounded-[inherit] before:bg-block before:transition-[background-color,scale] before:duration-150 hover:not-data-disabled:before:bg-block-hover active:not-data-disabled:before:scale-[0.96] motion-reduce:before:scale-100',
          // With forced colours the layer would paint over the edges that show the options.
          'forced-colors:before:hidden forced-colors:data-checked:border-0',
          'in-data-gliding:before:opacity-(--under,1)',
          // Before the page is interactive the chosen option draws its own piece.
          '[:where(:not([data-gliding]))>span>&]:data-checked:sn-loose [:where(:not([data-gliding]))>span>&]:data-checked:text-background [:where(:not([data-gliding]))>span>&]:data-checked:before:bg-foreground',
          className,
        )}
        {...props}
      >
        {label(children)}
      </RadioPrimitive.Root>
    </span>
  );
}

export { SegmentedControl, SegmentedControlItem };
