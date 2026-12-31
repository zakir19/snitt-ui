'use client';

import { Slider as SliderPrimitive } from '@base-ui/react/slider';
import { useCallback, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { numberFormat } from '../../lib/intl.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { minimum: 'Minimum', maximum: 'Maximum' };

/** Half the blade and the gap beside it, at rest and while that thumb is dragged. */
const CLEAR = { rest: '6px', dragging: '8px' };

export interface SliderMark {
  value: number;
  /** Written under the mark. Leave it out for a dot only. */
  label?: ReactNode;
}

export interface SliderProps extends Omit<SliderPrimitive.Root.Props, 'className'> {
  /** Points worth seeing on the track, as values or as values with a label. */
  marks?: readonly (number | SliderMark)[];
  /**
   * Shows the value above the thumb while it is dragged or focused from the
   * keyboard.
   * @default false
   */
  valueBubble?: boolean;
  /**
   * A name for each thumb, in order. A range calls them “Minimum” and “Maximum”
   * without it.
   */
  thumbLabels?: readonly string[];
  /** Words for a screen reader in place of the bare number, such as “3 days”. */
  getValueText?: (formatted: string, value: number, index: number) => string;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

interface Grip {
  x: number;
  y: number;
}

/**
 * Picks a number, or a range, by dragging. The track is cut at each thumb, and
 * the gap opens while you hold it.
 */
function Slider({
  marks,
  valueBubble = false,
  thumbLabels,
  getValueText,
  labels: own,
  className,
  children,
  min = 0,
  max = 100,
  orientation = 'horizontal',
  format,
  locale,
  value,
  defaultValue,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  onValueChange,
  ref,
  ...props
}: SliderProps) {
  const appLocale = useLocale();
  const labels = useLabels('slider', defaultLabels, own);
  const grip = useRef<Grip>(null);
  const [kept, setOwn] = useState<number | readonly number[]>(defaultValue ?? min);
  const initial = useRef(kept);
  // A form reset puts the hidden inputs back, so what is shown has to go with them.
  const watchForm = useCallback((node: HTMLElement | null) => {
    const form = node?.closest('form');
    if (!form) return;
    const restore = (event: Event): void => {
      if (!event.defaultPrevented) setOwn(initial.current);
    };
    form.addEventListener('reset', restore);
    return () => form.removeEventListener('reset', restore);
  }, []);
  const refs = useMemo(() => mergeRefs<HTMLDivElement>(watchForm, ref), [watchForm, ref]);
  const resolvedLocale = locale ?? appLocale;
  const current = value ?? kept;
  const count = Array.isArray(current) ? current.length : 1;
  const range = count > 1;
  const vertical = orientation === 'vertical';
  const thumbs = Array.from({ length: count }, (_, index) => index);
  const points = (marks ?? []).map((mark) => (typeof mark === 'number' ? { value: mark } : mark));
  const labelled = points.some((point) => point.label !== undefined);
  const percent = (number: number): number => (max > min ? ((Math.min(max, Math.max(min, number)) - min) / (max - min)) * 100 : 0);
  // A range fills between its thumbs, a single value from the start.
  const filled = (piece: number): boolean => (range ? piece > 0 && piece < count : piece === 0);

  const nameOf = (index: number): string | undefined => {
    if (thumbLabels?.[index]) return thumbLabels[index];
    if (!range) return ariaLabel;
    if (count === 2) return index === 0 ? labels.minimum : labels.maximum;
    return String(index + 1);
  };

  const release = (event: ReactPointerEvent<HTMLElement>): void => {
    grip.current = null;
    event.currentTarget.removeAttribute('data-grabbed');
  };

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      min={min}
      max={max}
      orientation={orientation}
      format={format}
      locale={resolvedLocale}
      ref={refs}
      value={current}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setOwn(next);
      }}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        'group/slider grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1',
        vertical ? 'w-fit justify-items-center' : 'w-full',
        className,
      )}
      {...props}
    >
      {children}
      <SliderPrimitive.Control
        data-slot="slider-control"
        className={cn(
          'relative col-span-full flex cursor-pointer touch-none select-none snitt-slider data-disabled:cursor-not-allowed',
          vertical ? 'h-44 w-6 justify-center py-1 pointer-coarse:w-11' : 'h-6 w-full items-center px-1 pointer-coarse:h-11',
          labelled && !vertical && 'mb-5',
          labelled && vertical && 'me-12 pointer-coarse:me-10',
        )}
        onPointerDown={(event) => {
          grip.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.removeAttribute('data-keys');
        }}
        onPointerMove={(event) => {
          const start = grip.current;
          if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) < 3) return;
          event.currentTarget.setAttribute('data-grabbed', '');
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(event) => event.currentTarget.setAttribute('data-keys', '')}
        // Once the keys are done with it, a new value glides again.
        onBlur={(event) => event.currentTarget.removeAttribute('data-keys')}
        render={({ style, children: track, ...control }, state) => (
          <div
            {...control}
            style={
              {
                ...style,
                ...Object.fromEntries(
                  state.values.flatMap((number, index) => [
                    [`--snitt-slider-${index}`, `${percent(number)}%`],
                    [
                      `--snitt-slider-clear-${index}`,
                      state.dragging && state.activeThumbIndex === index ? CLEAR.dragging : CLEAR.rest,
                    ],
                  ]),
                ),
              } as CSSProperties
            }
          >
            {track}
            {labelled ? (
              <span
                aria-hidden="true"
                data-slot="slider-marks"
                className={cn(
                  'absolute text-xs whitespace-nowrap text-muted-foreground tabular-nums',
                  vertical ? 'inset-y-1 inset-s-full ms-1' : 'inset-x-1 top-full h-5',
                )}
              >
                {points.map((point) => {
                  const at = percent(point.value);
                  const inside = range
                    ? point.value >= (state.values[0] ?? min) && point.value <= (state.values.at(-1) ?? max)
                    : point.value <= (state.values[0] ?? min);
                  return (
                    <span
                      key={point.value}
                      // Each label shifts by its own position, so the outer ones stay inside.
                      style={{ [vertical ? 'bottom' : 'insetInlineStart']: `${at}%`, '--at': `${at}%` } as CSSProperties}
                      className={cn(
                        'absolute transition-colors duration-120',
                        vertical
                          ? 'inset-s-0 translate-y-(--at)'
                          : '-translate-x-(--at) rtl:translate-x-(--at)',
                        inside && 'text-foreground',
                      )}
                    >
                      {point.label}
                    </span>
                  );
                })}
              </span>
            ) : null}
          </div>
        )}
      >
        <SliderPrimitive.Track data-slot="slider-track" className={cn('relative', vertical ? 'h-full w-2' : 'h-2 w-full')}>
          {Array.from({ length: count + 1 }, (_, piece) => {
            const first = piece === 0;
            const end = piece === count;
            return (
              <span
                key={piece}
                aria-hidden="true"
                data-slot="slider-piece"
                data-filled={filled(piece) ? '' : undefined}
                data-orientation={orientation}
                style={
                  {
                    '--from': first ? '0%' : `var(--snitt-slider-${piece - 1})`,
                    '--to': end ? '100%' : `var(--snitt-slider-${piece})`,
                    '--start-clear': first ? '0px' : `var(--snitt-slider-clear-${piece - 1})`,
                    '--end-clear': end ? '0px' : `var(--snitt-slider-clear-${piece})`,
                    '--start-radius': first ? '4px' : '2px',
                    '--end-radius': end ? '4px' : '2px',
                  } as CSSProperties
                }
                className={cn(
                  'absolute inset-0 transition-[background-color] duration-120 snitt-slider-piece forced-color-adjust-none',
                  filled(piece)
                    ? 'bg-primary group-data-disabled/slider:bg-input forced-colors:bg-[Highlight]'
                    : 'bg-secondary forced-colors:bg-[GrayText]',
                )}
              >
                {points
                  .filter((point) => point.value > min && point.value < max)
                  .map((point) => (
                    <span
                      key={point.value}
                      style={{ [vertical ? 'bottom' : 'insetInlineStart']: `${percent(point.value)}%` }}
                      className={cn(
                        'absolute size-0.5 rounded-full forced-colors:bg-[Canvas]',
                        vertical ? 'inset-s-[3px] -mb-px' : 'top-[3px] -ms-px',
                        filled(piece) ? 'bg-primary-foreground' : 'bg-muted-foreground',
                      )}
                    />
                  ))}
              </span>
            );
          })}
          {thumbs.map((index) => (
            <SliderPrimitive.Thumb
              key={index}
              index={index}
              data-slot="slider-thumb"
              aria-label={nameOf(index)}
              aria-labelledby={nameOf(index) === undefined ? ariaLabelledBy : undefined}
              getAriaValueText={getValueText ? (text, number) => getValueText(text, number, index) : undefined}
              // Base UI centres the thumb by its own idea of the direction. CSS knows the real one.
              style={{
                [vertical ? 'bottom' : 'insetInlineStart']: `var(--snitt-slider-${index})`,
                translate: vertical ? '-50% 50%' : 'var(--snitt-slider-half) -50%',
              }}
              className={cn(
                !vertical && '[--snitt-slider-half:-50%] rtl:[--snitt-slider-half:50%]',
                'group/thumb rounded-[3px] sn-target has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                vertical ? 'h-1.5 w-5' : 'h-5 w-1.5',
              )}
              render={(thumb, state) => {
                const held = state.dragging && state.activeThumbIndex === index;
                const at = `var(--snitt-slider-${index})`;
                return (
                  <div {...thumb} data-held={held ? '' : undefined}>
                    <span
                      data-slot="slider-blade"
                      className={cn(
                        'absolute inset-0 rounded-[3px] bg-primary [transition:scale_var(--spring-press),background-color_120ms] motion-reduce:transition-none',
                        'group-data-disabled/slider:bg-input forced-colors:bg-[CanvasText] forced-color-adjust-none',
                        // Held, it narrows to a blade and stands a little taller.
                        vertical
                          ? 'group-not-data-disabled/slider:group-hover/thumb:scale-x-110 group-data-held/thumb:scale-x-120 group-data-held/thumb:scale-y-50'
                          : 'group-not-data-disabled/slider:group-hover/thumb:scale-y-110 group-data-held/thumb:scale-x-50 group-data-held/thumb:scale-y-120',
                      )}
                    />
                    {valueBubble ? (
                      <span
                        aria-hidden="true"
                        data-slot="slider-bubble"
                        style={
                          vertical
                            ? undefined
                            : ({ '--shift': `calc(${at} * -1)`, '--shift-rtl': at } as CSSProperties)
                        }
                        className={cn(
                          'pointer-events-none absolute z-10 w-max',
                          vertical
                            ? 'inset-s-full top-1/2 ms-2 -translate-y-1/2'
                            : 'bottom-full inset-s-1/2 mb-2 translate-x-(--shift) rtl:translate-x-(--shift-rtl)',
                        )}
                      >
                        <span
                          className={cn(
                            'block rounded-md border border-transparent bg-foreground px-2 py-0.5 text-xs leading-5 font-medium text-background tabular-nums',
                            'translate-y-1.5 scale-90 opacity-0 [transition:translate_var(--spring-pop),scale_var(--spring-pop),opacity_100ms]',
                            'group-data-held/thumb:translate-y-0 group-data-held/thumb:scale-100 group-data-held/thumb:opacity-100',
                            'group-has-focus-visible/thumb:translate-y-0 group-has-focus-visible/thumb:scale-100 group-has-focus-visible/thumb:opacity-100',
                            'motion-reduce:translate-y-0 motion-reduce:scale-100',
                          )}
                        >
                          {numberFormat(typeof locale === 'string' ? locale : appLocale, format).format(state.values[index] ?? min)}
                        </span>
                      </span>
                    ) : null}
                    {thumb.children}
                  </div>
                );
              }}
            />
          ))}
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export interface SliderLabelProps extends Omit<SliderPrimitive.Label.Props, 'className'> {
  className?: string;
}

/** The visible name of the slider. It goes inside `Slider`. */
function SliderLabel({ className, ...props }: SliderLabelProps) {
  return (
    <SliderPrimitive.Label
      data-slot="slider-label"
      className={cn('min-w-0 text-sm leading-5 font-medium select-none', className)}
      {...props}
    />
  );
}

export interface SliderValueProps extends Omit<SliderPrimitive.Value.Props, 'className'> {
  className?: string;
}

/** The current value, written beside the label. */
function SliderValue({ className, ...props }: SliderValueProps) {
  return (
    <SliderPrimitive.Value
      data-slot="slider-value"
      className={cn('col-start-2 text-end text-sm leading-5 text-muted-foreground', className)}
      {...props}
    />
  );
}

export { Slider, SliderLabel, SliderValue };
