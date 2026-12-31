'use client';

import { createContext, use, useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { numberFormat } from '../../lib/intl.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type CompareSliderOrientation = 'horizontal' | 'vertical';

const defaultLabels = { name: 'Comparison', value: '{percent} of the first one showing' };

const OrientationContext = createContext<CompareSliderOrientation>('horizontal');

export interface CompareSliderProps extends Omit<ComponentProps<'div'>, 'defaultValue'> {
  /** Where the cut is, as a percentage of the first one that shows. */
  value?: number;
  /**
   * Where the cut starts.
   * @default 50
   */
  defaultValue?: number;
  /** Called while the cut moves. */
  onValueChange?: (value: number) => void;
  /**
   * `vertical` puts one above the other and the cut runs across.
   * @default 'horizontal'
   */
  orientation?: CompareSliderOrientation;
  /**
   * How far one arrow key moves the cut, in percent.
   * @default 2
   */
  step?: number;
  /**
   * Keeps the cut where it is.
   * @default false
   */
  disabled?: boolean;
  /** Replaces the name of the slider and how its position is read. `{percent}` is filled in. */
  labels?: { name?: string; value?: string };
}

/** Two pictures or two elements, one laid over the other, with a cut to drag between them. */
function CompareSlider({
  value: controlled,
  defaultValue = 50,
  onValueChange,
  orientation = 'horizontal',
  step = 2,
  disabled = false,
  labels,
  className,
  style,
  children,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...props
}: CompareSliderProps) {
  const text = useLabels('compare-slider', defaultLabels, labels);
  const locale = useLocale();
  const [value, setValue] = useControllableState({ value: controlled, defaultValue, onChange: onValueChange });
  // `held` opens the cut. Every change travels there, except while the finger
  // moves, when the cut has to stay right under it. One transition that only a
  // drag switches off: taking it away on release would cut a click's travel short.
  const [held, setHeld] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const start = useRef(0);
  const vertical = orientation === 'vertical';

  const follow = (event: PointerEvent<HTMLDivElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    let share = vertical ? (event.clientY - box.top) / box.height : (event.clientX - box.left) / box.width;
    if (!vertical && getComputedStyle(event.currentTarget).direction === 'rtl') share = 1 - share;
    setValue(Math.round(Math.min(1, Math.max(0, share)) * 1000) / 10);
  };

  const release = (): void => {
    setHeld(false);
    setDragging(false);
  };

  return (
    <OrientationContext value={orientation}>
      <div
        data-slot="compare-slider"
        data-orientation={orientation}
        data-held={held || undefined}
        data-dragging={dragging || undefined}
        data-disabled={disabled || undefined}
        className={cn(
          'group/compare relative isolate grid min-w-0 overflow-clip rounded-xl bg-background select-none',
          '[--gap:var(--cut,2px)] data-held:[--gap:calc(var(--cut,2px)*3)]',
          !disabled && (vertical ? 'cursor-ns-resize touch-pan-x' : 'cursor-ew-resize touch-pan-y'),
          className,
        )}
        style={{ ['--position' as string]: `${value}%`, ...style }}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (disabled || event.button !== 0 || event.defaultPrevented) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture?.(event.pointerId);
          // A press is not keyboard focus, so it draws no ring where browsers can be told.
          const quiet = { preventScroll: true, focusVisible: false };
          input.current?.focus(quiet);
          start.current = vertical ? event.clientY : event.clientX;
          setHeld(true);
          follow(event);
        }}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          if (!held) return;
          if (Math.abs((vertical ? event.clientY : event.clientX) - start.current) > 3) setDragging(true);
          follow(event);
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          release();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          release();
        }}
        onLostPointerCapture={release}
        {...props}
      >
        {children}
        <input
          ref={input}
          type="range"
          data-slot="compare-slider-input"
          className="peer sr-only"
          min={0}
          max={100}
          step="any"
          value={value}
          disabled={disabled}
          aria-label={text.name}
          aria-orientation={orientation}
          aria-valuetext={text.value.replace('{percent}', numberFormat(locale, { style: 'percent' }).format(value / 100))}
          onChange={(event) => setValue(Number(event.target.value))}
          onKeyDown={(event) => {
            // Our own steps: the native ones are one hundredth with `step="any"`, and the
            // vertical direction has to follow the picture, where down means more.
            const forward = vertical ? 'ArrowDown' : getComputedStyle(event.currentTarget).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
            const moves: Record<string, number> = {
              ArrowRight: forward === 'ArrowLeft' ? -step : step,
              ArrowLeft: forward === 'ArrowLeft' ? step : -step,
              ArrowDown: vertical ? step : -step,
              ArrowUp: vertical ? -step : step,
              PageUp: vertical ? -step * 5 : step * 5,
              PageDown: vertical ? step * 5 : -step * 5,
              Home: -100,
              End: 100,
            };
            const move = moves[event.key];
            if (move === undefined) return;
            event.preventDefault();
            setValue(Math.min(100, Math.max(0, value + move)));
          }}
        />
        {/* The grip rides on the cut. The sheet it sits in is as large as the slider, so a percentage of itself is the position. */}
        <span
          aria-hidden="true"
          data-slot="compare-slider-handle"
          className={cn(
            'pointer-events-none absolute inset-0 z-2 group-data-disabled/compare:hidden',
            '[transition:translate_var(--spring-press)] group-data-dragging/compare:[transition:none] motion-reduce:transition-none!',
            vertical
              ? 'translate-y-(--position)'
              : 'translate-x-(--position) rtl:translate-x-[calc(var(--position)*-1)]',
            'peer-focus-visible:[&>span]:outline-2 peer-focus-visible:[&>span]:outline-offset-2 peer-focus-visible:[&>span]:outline-ring',
          )}
        >
          <span
            className={cn(
              'absolute flex items-center justify-center gap-0.5 rounded-full border border-input bg-card',
              '[transition:width_var(--spring-press),height_var(--spring-press)] motion-reduce:transition-none',
              vertical
                ? 'top-0 left-1/2 h-5 w-10 -translate-1/2 flex-col group-data-held/compare:w-14' // lint-ok: logical - centred, the same in both directions
                : 'inset-s-0 top-1/2 h-10 w-5 -translate-y-1/2 -translate-x-1/2 group-data-held/compare:h-14 rtl:translate-x-1/2',
            )}
          >
            <span className={cn('rounded-full bg-foreground forced-colors:bg-[CanvasText]', vertical ? 'h-0.5 w-4' : 'h-4 w-0.5')} />
          </span>
        </span>
      </div>
    </OrientationContext>
  );
}

export interface CompareSliderSideProps extends ComponentProps<'div'> {
  /** A short name in the corner, such as “Before”. It is cut away along with its side. */
  label?: ReactNode;
}

const sideClass = [
  '[grid-area:1/1] relative min-w-0 [&_img]:pointer-events-none [&_img]:block [&_img]:size-full [&_img]:object-cover',
  '[transition:clip-path_var(--spring-press)] group-data-dragging/compare:[transition:none] motion-reduce:transition-none!',
];

const labelClass = 'absolute rounded-md border border-transparent bg-card px-2 py-0.5 text-xs leading-4 font-medium text-card-foreground';

/** The one that shows before the cut: at the start, or on top. */
function CompareSliderBefore({ label, className, children, ...props }: CompareSliderSideProps) {
  const vertical = use(OrientationContext) === 'vertical';
  return (
    <div
      data-slot="compare-slider-before"
      className={cn(
        sideClass,
        'z-1',
        vertical
          ? '[clip-path:inset(0_0_calc(100%-var(--position)+var(--gap)/2)_0)]'
          : '[clip-path:inset(0_calc(100%-var(--position)+var(--gap)/2)_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%-var(--position)+var(--gap)/2))]',
        className,
      )}
      {...props}
    >
      {children}
      {label ? <span className={cn(labelClass, 'inset-s-3 top-3')}>{label}</span> : null}
    </div>
  );
}

/** The one that shows after the cut: at the end, or underneath. */
function CompareSliderAfter({ label, className, children, ...props }: CompareSliderSideProps) {
  const vertical = use(OrientationContext) === 'vertical';
  return (
    <div
      data-slot="compare-slider-after"
      className={cn(
        sideClass,
        vertical
          ? '[clip-path:inset(calc(var(--position)+var(--gap)/2)_0_0_0)]'
          : '[clip-path:inset(0_0_0_calc(var(--position)+var(--gap)/2))] rtl:[clip-path:inset(0_calc(var(--position)+var(--gap)/2)_0_0)]',
        className,
      )}
      {...props}
    >
      {children}
      {label ? <span className={cn(labelClass, vertical ? 'inset-s-3 bottom-3' : 'inset-e-3 top-3')}>{label}</span> : null}
    </div>
  );
}

export { CompareSlider, CompareSliderAfter, CompareSliderBefore };
