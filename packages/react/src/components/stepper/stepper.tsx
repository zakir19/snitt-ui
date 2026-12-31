'use client';

import {
  Children,
  createContext,
  use,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';

const defaultLabels = { completed: 'Completed', error: 'Needs attention', loading: 'Loading' };

export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperState = 'done' | 'current' | 'upcoming';

interface StepperContextValue {
  value: number;
  setValue: (value: number) => void;
  orientation: StepperOrientation;
  linear: boolean;
  id: string;
  labels: typeof defaultLabels;
}

interface ItemContextValue {
  step: number;
  state: StepperState;
  error: boolean;
  loading: boolean;
  reachable: boolean;
  disabled: boolean;
}

const StepperContext = createContext<StepperContextValue | null>(null);
const PlaceContext = createContext<{ step: number; last: boolean }>({ step: 1, last: true });
const ItemContext = createContext<ItemContextValue | null>(null);

function useStepper(): StepperContextValue {
  const context = use(StepperContext);
  if (!context) throw new Error('Stepper parts have to be inside <Stepper>.');
  return context;
}

export interface StepperProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The current step, counting from 1. */
  value?: number;
  /** The first current step when it keeps track itself. @default 1 */
  defaultValue?: number;
  /** Called with the step that was asked for. */
  onValueChange?: (value: number) => void;
  /**
   * Which way the steps run.
   * @default 'horizontal'
   */
  orientation?: StepperOrientation;
  /**
   * Steps have to be taken in order: only the current one, the ones before it
   * and the completed ones can be pressed.
   * @default true
   */
  linear?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
}

/** A task in several steps. */
function Stepper({
  value: valueProp,
  defaultValue = 1,
  onValueChange,
  orientation = 'horizontal',
  linear = true,
  labels,
  className,
  ...props
}: StepperProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const text = useLabels('stepper', defaultLabels, labels);
  const id = useId();

  const [last, setLast] = useState<{ value: number; direction: 'none' | 'next' | 'back' }>({ value, direction: 'none' });
  if (last.value !== value) setLast({ value, direction: value > last.value ? 'next' : 'back' });

  const context = useMemo(
    () => ({ value, setValue, orientation, linear, id, labels: text }),
    [value, setValue, orientation, linear, id, text],
  );
  return (
    <StepperContext value={context}>
      <div
        data-slot="stepper"
        data-orientation={orientation}
        data-direction={last.direction}
        className={cn('@container/stepper flex w-full min-w-0 flex-col gap-4', className)}
        {...props}
      />
    </StepperContext>
  );
}

/** The steps, in order. */
function StepperList({ className, children, ...props }: ComponentProps<'ol'>) {
  const { orientation } = useStepper();
  const steps = Children.toArray(children);
  return (
    <ol
      data-slot="stepper-list"
      // The trigger has room for its focus ring. Without this the numbers would not line up with the page.
      className={cn('-ms-1.25 flex w-full min-w-0', orientation === 'vertical' ? 'flex-col' : 'items-center gap-2', className)}
      {...props}
    >
      {steps.map((child, index) => (
        <PlaceContext key={index} value={{ step: index + 1, last: index === steps.length - 1 }}>
          {child}
        </PlaceContext>
      ))}
    </ol>
  );
}

export interface StepperItemProps extends ComponentProps<'li'> {
  /** Marks the step as done. Without it, every step before the current one is. */
  completed?: boolean;
  /** Something in this step has to be fixed. @default false */
  error?: boolean;
  /** The step is being saved or checked. @default false */
  loading?: boolean;
  /** Cannot be pressed. @default false */
  disabled?: boolean;
}

/** One step, and the line to the next. */
function StepperItem({
  completed,
  error = false,
  loading = false,
  disabled = false,
  className,
  children,
  ...props
}: StepperItemProps) {
  const { value, orientation, linear } = useStepper();
  const { step, last } = use(PlaceContext);
  const done = completed ?? step < value;
  const state: StepperState = step === value ? 'current' : done ? 'done' : 'upcoming';
  const reachable = !disabled && (!linear || step <= value || done);
  const item = useMemo(
    () => ({ step, state, error, loading, reachable, disabled }),
    [step, state, error, loading, reachable, disabled],
  );
  const vertical = orientation === 'vertical';

  return (
    <ItemContext value={item}>
      <li
        data-slot="stepper-item"
        data-state={state}
        className={cn(
          'relative min-w-0',
          vertical
            ? ['flex flex-col', last ? '' : 'pb-4']
            : [
                'flex items-center gap-2',
                last ? 'flex-initial' : 'flex-1',
                // In a narrow row the one step with words may take more than its share.
                !last && '@max-[34rem]/stepper:min-w-min',
              ],
          className,
        )}
        {...props}
      >
        {children}
        {last ? null : (
          <span
            data-slot="stepper-separator"
            data-filled={done || undefined}
            aria-hidden="true"
            className={cn(
              'overflow-hidden rounded-full bg-secondary forced-colors:bg-[GrayText] forced-colors:[forced-color-adjust:none]',
              vertical ? 'absolute inset-s-[18.5px] top-11 bottom-1 w-1' : 'relative h-1 min-w-3 flex-1',
            )}
          >
            {/* Cut at a slant, so it goes in like a blade. */}
            <span
              className={cn(
                'absolute inset-0 bg-foreground forced-colors:bg-[Highlight] motion-reduce:transition-none',
                '[transition:clip-path_200ms_var(--ease-glide)] data-filled:[transition:clip-path_320ms_var(--ease-glide)]',
                vertical
                  ? '[clip-path:polygon(0_0,100%_0,100%_-8px,0_0)] data-filled:[clip-path:polygon(0_0,100%_0,100%_100%,0_calc(100%+8px))]'
                  : '[clip-path:polygon(0_0,0_0,-8px_100%,0_100%)] data-filled:[clip-path:polygon(0_0,calc(100%+8px)_0,100%_100%,0_100%)] rtl:-scale-x-100',
              )}
              data-filled={done || undefined}
            />
          </span>
        )}
      </li>
    </ItemContext>
  );
}

/** The number, which gives way to a drawn tick, a warning or a spinner. */
function StepperIndicator({ className, ...props }: ComponentProps<'span'>) {
  const item = use(ItemContext);
  if (!item) return null;
  const { step, state, error, loading } = item;
  const mark = loading ? 'loading' : error ? 'error' : state === 'done' ? 'done' : 'number';
  const current = state === 'current';
  const layer = '[grid-area:1/1] [transition:opacity_140ms_ease,scale_var(--spring-pop)] motion-reduce:scale-100';

  return (
    <span
      data-slot="stepper-indicator"
      aria-hidden="true"
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-md border border-transparent text-sm font-medium tabular-nums',
        '[transition:background-color_160ms_ease,color_160ms_ease,border-radius_var(--spring-loose),scale_var(--spring-loose)] motion-reduce:scale-100 motion-reduce:transition-colors',
        error ? 'bg-destructive text-destructive-foreground' : 'bg-block text-secondary-foreground',
        // The step you move to comes loose once the line has reached it.
        current && [
          'sn-loose scale-110 in-data-[direction=next]:delay-150',
          error ? '' : 'bg-foreground text-background',
        ],
        className,
      )}
      {...props}
    >
      <span className={cn(layer, mark === 'number' ? '' : 'scale-60 opacity-0')}>{step}</span>
      <svg viewBox="0 0 24 24" fill="none" className={cn(layer, 'size-5', mark === 'done' ? '' : 'opacity-0')}>
        <path
          d="M5.5 12.5 10 17 18.5 7.5"
          pathLength="1"
          strokeDasharray="1 2"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn('sn-draw', mark === 'done' ? 'delay-75 [stroke-dashoffset:0]' : '[stroke-dashoffset:1.1]')}
        />
      </svg>
      <span className={cn(layer, 'text-base font-semibold', mark === 'error' ? '' : 'scale-60 opacity-0')}>!</span>
      {mark === 'loading' ? <Spinner label="" className="[grid-area:1/1]" /> : null}
    </span>
  );
}

export interface StepperTriggerProps extends ComponentProps<'button'> {
  /** Called before the step changes. Call `preventDefault` to stay. */
  onClick?: ComponentProps<'button'>['onClick'];
}

/** The button that goes to a step. Its indicator is drawn for you. */
function StepperTrigger({ className, children, onClick, ...props }: StepperTriggerProps) {
  const { setValue, orientation, labels } = useStepper();
  const item = use(ItemContext);
  if (!item) throw new Error('StepperTrigger has to be inside <StepperItem>.');
  const { step, state, error, loading, reachable } = item;
  const note = loading ? labels.loading : error ? labels.error : state === 'done' ? labels.completed : '';

  return (
    <button
      type="button"
      data-slot="stepper-trigger"
      data-state={state}
      data-error={error || undefined}
      aria-current={state === 'current' ? 'step' : undefined}
      // Not `disabled`: a step that closes under someone would drop their focus.
      aria-disabled={!reachable || undefined}
      className={cn(
        'sn-press sn-focus sn-target group/step relative flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border border-transparent p-1 text-start',
        'aria-disabled:cursor-default',
        orientation === 'vertical' ? 'w-full' : 'max-w-full',
        // Its words are all the row shows, so they are cut only past half of it.
        orientation === 'horizontal' && state === 'current' && '@max-[34rem]/stepper:w-max @max-[34rem]/stepper:max-w-[55cqw] @max-[34rem]/stepper:shrink-0',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && reachable) setValue(step);
      }}
      {...props}
    >
      <StepperIndicator />
      {/* In a narrow row only the current step keeps its words in view. */}
      <span
        data-slot="stepper-text"
        className={cn(
          'grid min-w-0',
          orientation === 'horizontal' && state !== 'current' && '@max-[34rem]/stepper:sr-only',
          // Under about 290px even the current title pushes the last step out.
          orientation === 'horizontal' && state === 'current' && '@max-[18rem]/stepper:sr-only',
        )}
      >
        {children}
        {note ? <span className="sr-only">{note}</span> : null}
      </span>
    </button>
  );
}

/** The name of a step. */
function StepperTitle({ className, ...props }: ComponentProps<'span'>) {
  const { id } = useStepper();
  const item = use(ItemContext);
  return (
    <span
      data-slot="stepper-title"
      id={item ? `${id}-${item.step}` : undefined}
      className={cn(
        'truncate text-sm font-medium text-foreground group-data-[state=upcoming]/step:text-muted-foreground group-data-error/step:text-destructive-ink',
        className,
      )}
      {...props}
    />
  );
}

/** A short line under the title. */
function StepperDescription({ className, ...props }: ComponentProps<'span'>) {
  return <span data-slot="stepper-description" className={cn('truncate text-xs text-muted-foreground', className)} {...props} />;
}

export interface StepperContentProps extends ComponentProps<'div'> {
  /**
   * Which step this belongs to. Inside a `StepperItem` it is that step, so
   * leave it out there.
   */
  step?: number;
}

/**
 * What a step holds. It stays mounted while hidden, so nothing typed is lost.
 * When you move to it, focus goes to its first heading.
 */
function StepperContent({ step: stepProp, className, children, ...props }: StepperContentProps) {
  const { value, id, orientation } = useStepper();
  const item = use(ItemContext);
  const step = stepProp ?? item?.step ?? 1;
  const active = step === value;
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef(active);

  useLayoutEffect(() => {
    const before = was.current;
    was.current = active;
    const content = ref.current;
    if (before || !active || !content) return;
    // A change that came from somewhere else on the page leaves focus where it is.
    const root = content.closest('[data-slot=stepper]');
    if (document.activeElement !== document.body && !root?.contains(document.activeElement)) return;
    const target = content.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6') ?? content;
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus();
  }, [active]);

  const shared = {
    ref,
    'data-slot': 'stepper-content',
    'data-active': active || undefined,
    role: 'group',
    'aria-labelledby': `${id}-${step}`,
  } as const;

  // Under its own step in a vertical stepper: the space opens and closes.
  if (item && orientation === 'vertical') {
    return (
      <div
        {...shared}
        inert={!active}
        className={cn(
          // In line with the words of the step, minus the room for focus rings below.
          'group/content grid ps-10.75 outline-none motion-reduce:transition-none', // lint-ok: outline - the box inside draws the ring
          active
            ? 'grid-rows-[1fr] [transition:grid-template-rows_var(--spring-settle),opacity_200ms_ease_80ms]'
            : 'invisible grid-rows-[0fr] opacity-0 [transition:grid-template-rows_200ms_var(--ease-snap),opacity_120ms_ease,visibility_200ms]',
        )}
        {...props}
      >
        <div className="min-h-0 overflow-clip">
          {/* The ring is drawn here: around the whole row it would cross the line between the steps. */}
          <div
            className={cn(
              'rounded-lg p-1 pt-2 group-focus-visible/content:-outline-offset-2 group-focus-visible/content:[outline:2px_solid_var(--ring)]',
              className,
            )}
          >
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      {...shared}
      hidden={!active}
      // It comes from the side you are heading to. Nothing moves before the first change.
      className={cn(
        'sn-focus min-w-0 rounded-lg [transition:opacity_160ms_var(--ease-snap),translate_var(--spring-move)]',
        'in-data-[direction=next]:starting:translate-x-4 in-data-[direction=next]:starting:opacity-0',
        'in-data-[direction=back]:starting:-translate-x-4 in-data-[direction=back]:starting:opacity-0',
        'rtl:in-data-[direction=next]:starting:-translate-x-4 rtl:in-data-[direction=back]:starting:translate-x-4',
        'motion-reduce:starting:translate-none!',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperList, StepperTitle, StepperTrigger };
