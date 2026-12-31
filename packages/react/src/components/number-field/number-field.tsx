'use client';

import { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field';
import { MinusIcon, MoveHorizontalIcon, PlusIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { motion, prefersReducedMotion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type NumberFieldSize = 'sm' | 'default' | 'lg';

const defaultLabels = { increase: 'Increase', decrease: 'Decrease', roleDescription: 'Number field' };

/** A stepper press that the digits have not shown yet. */
interface Step {
  direction: 1 | -1;
}

interface NumberFieldContextValue {
  size: NumberFieldSize;
  labels: typeof defaultLabels;
  min: number | undefined;
  max: number | undefined;
  step: RefObject<Step | null>;
}

const NumberFieldContext = createContext<NumberFieldContextValue | null>(null);

function useNumberField(): NumberFieldContextValue {
  const context = use(NumberFieldContext);
  if (!context) throw new Error('Number field parts need a <NumberField> around them.');
  return context;
}

export interface NumberFieldProps extends Omit<NumberFieldPrimitive.Root.Props, 'className'> {
  /**
   * Height of the field and its steppers. Match it to the buttons on the same row.
   * @default 'default'
   */
  size?: NumberFieldSize;
  /** Shown while the field is empty. Only for the parts the field draws itself. */
  placeholder?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

/**
 * A number with a minus and a plus, cut from one block. Without children it
 * draws all three parts itself.
 */
function NumberField({
  size = 'default',
  labels: own,
  placeholder,
  locale,
  min,
  max,
  onValueChange,
  value: valueProp,
  defaultValue,
  ref,
  className,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: NumberFieldProps) {
  const appLocale = useLocale();
  const labels = useLabels('number-field', defaultLabels, own);
  const step = useRef<Step | null>(null);
  const context = useMemo(() => ({ size, labels, min, max, step }), [size, labels, min, max]);
  const [value, setValue] = useControllableState<number | null>({ value: valueProp, defaultValue: defaultValue ?? null });

  // A form reset puts back the starting value, as it does for a plain input.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = root.current?.closest('form');
    if (!form) return;
    const reset = (): void => setValue(defaultValue ?? null);
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [defaultValue, setValue]);

  return (
    <NumberFieldContext value={context}>
      <NumberFieldPrimitive.Root
        ref={mergeRefs(root, ref)}
        data-slot="number-field"
        value={value}
        locale={locale ?? appLocale}
        min={min}
        max={max}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          // Only a press on a stepper rolls. Typing, arrow keys and scrubbing are instant.
          const pressed = details.reason === 'increment-press' ? 1 : details.reason === 'decrement-press' ? -1 : 0;
          step.current = pressed && !details.isCanceled ? { direction: pressed } : null;
          if (!details.isCanceled) setValue(next);
        }}
        className={cn('group/number grid w-36 max-w-full min-w-0 gap-1.5', className)}
        {...props}
      >
        {children ?? (
          <NumberFieldGroup>
            <NumberFieldDecrement />
            <NumberFieldInput aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} placeholder={placeholder} />
            <NumberFieldIncrement />
          </NumberFieldGroup>
        )}
      </NumberFieldPrimitive.Root>
    </NumberFieldContext>
  );
}

export interface NumberFieldGroupProps extends Omit<NumberFieldPrimitive.Group.Props, 'className'> {
  className?: string;
}

/** The block the steppers and the value are cut from. */
function NumberFieldGroup({ className, ...props }: NumberFieldGroupProps) {
  return (
    <NumberFieldPrimitive.Group
      data-slot="number-field-group"
      className={cn('relative w-full min-w-0 sn-cut-x', className)}
      {...props}
    />
  );
}

/** At a limit the whole block gives a little towards the side that was pressed, and springs back. */
function resist(from: Element, direction: 1 | -1): void {
  const root = from.closest<HTMLElement>('[data-slot="number-field"]');
  const group = from.closest<HTMLElement>('[data-slot="number-field-group"]');
  if (!group || root?.matches('[data-disabled], [data-readonly]')) return;
  const sign = getComputedStyle(group).direction === 'rtl' ? -direction : direction;
  motion(group, { translate: ['0px 0px', `${3 * sign}px 0px`, '0px 0px'] }, { duration: 260 });
}

const stepperSizes: Record<NumberFieldSize, string> = {
  sm: 'h-8 w-8 rounded-md',
  default: 'h-9 w-9',
  lg: 'h-11 w-11',
};

export interface NumberFieldStepperProps extends Omit<NumberFieldPrimitive.Increment.Props, 'className'> {
  className?: string;
}

function stepperClass(size: NumberFieldSize, className: string | undefined): string {
  return cn(
    'sn-press sn-focus sn-target relative grid shrink-0 cursor-pointer place-items-center rounded-lg border border-input bg-card text-card-foreground select-none',
    'not-data-disabled:hover:bg-accent data-disabled:cursor-not-allowed data-disabled:*:opacity-40',
    'group-data-disabled/number:border-border group-data-disabled/number:bg-muted group-data-readonly/number:bg-muted',
    '[&_svg]:pointer-events-none [&_svg]:size-4',
    stepperSizes[size],
    className,
  );
}

/** Takes one step down. Hold it to keep going, hold Shift for the large step. */
function NumberFieldDecrement({ className, children, onPointerDownCapture, ...props }: NumberFieldStepperProps) {
  const { size, labels } = useNumberField();
  return (
    <NumberFieldPrimitive.Decrement
      data-slot="number-field-decrement"
      aria-label={labels.decrease}
      className={stepperClass(size, className)}
      onPointerDownCapture={(event) => {
        onPointerDownCapture?.(event);
        if (event.currentTarget.hasAttribute('data-disabled')) resist(event.currentTarget, -1);
      }}
      {...props}
    >
      {children ?? <MinusIcon aria-hidden="true" />}
    </NumberFieldPrimitive.Decrement>
  );
}

/** Takes one step up. */
function NumberFieldIncrement({ className, children, onPointerDownCapture, ...props }: NumberFieldStepperProps) {
  const { size, labels } = useNumberField();
  return (
    <NumberFieldPrimitive.Increment
      data-slot="number-field-increment"
      aria-label={labels.increase}
      className={stepperClass(size, className)}
      onPointerDownCapture={(event) => {
        onPointerDownCapture?.(event);
        if (event.currentTarget.hasAttribute('data-disabled')) resist(event.currentTarget, 1);
      }}
      {...props}
    >
      {children ?? <PlusIcon aria-hidden="true" />}
    </NumberFieldPrimitive.Increment>
  );
}

interface Roller {
  text: string;
  at: number;
}

/** One character of the copy that rolls. */
function cell(character: string): HTMLSpanElement {
  const box = document.createElement('span');
  box.style.cssText = 'position:relative;display:inline-block;white-space:pre';
  box.textContent = character;
  return box;
}

/**
 * The input cannot move its own characters, so a copy of the text is laid over
 * it for a moment: the digits that differ roll, and then the input has it back.
 */
function roll(overlay: HTMLElement, input: HTMLInputElement, from: string, to: string, direction: 1 | -1): void {
  const before = [...from];
  const after = [...to];
  const moves: Animation[] = [];
  const cells = after.map((character, index) => {
    // Counted from the end, the units stay the units when a digit is added.
    const old = before[before.length - after.length + index];
    const box = cell('');
    const next = cell(character);
    box.append(next);
    if (old === character) return box;
    const up = motion(next, { translate: [`0 ${60 * direction}%`, '0 0'], opacity: [0, 1] }, { spring: 'press' });
    if (up) moves.push(up);
    if (old !== undefined) {
      const ghost = cell(old);
      ghost.style.cssText += ';position:absolute;inset:0';
      box.append(ghost);
      const out = motion(ghost, { translate: ['0 0', `0 ${-60 * direction}%`], opacity: [1, 0] }, { spring: 'press' });
      if (out) {
        out.effect?.updateTiming({ fill: 'forwards' });
        moves.push(out);
      }
    }
    return box;
  });
  overlay.replaceChildren(...cells);
  // The copy is written where the input writes, or the digits would jump as they swap places.
  const written = getComputedStyle(input);
  overlay.dir = written.direction;
  overlay.style.justifyContent = written.textAlign;
  overlay.style.paddingInline = written.paddingInline;
  input.style.color = 'transparent';
  const last = moves.at(-1);
  if (!last) {
    settle(overlay, input);
    return;
  }
  // A newer roll or a typed character removes these cells first, so this one is ignored.
  const first = cells[0];
  const done = (): void => {
    if (first && overlay.contains(first)) settle(overlay, input);
  };
  last.finished.then(done, done);
}

function settle(overlay: HTMLElement, input: HTMLInputElement): void {
  overlay.replaceChildren();
  input.style.color = '';
}

interface ValueProps {
  input: ComponentProps<'input'>;
  text: string;
  value: number | null;
  disabled: boolean;
  readOnly: boolean;
  scrubbing: boolean;
  valueRef: RefObject<number | null>;
}

/** The middle piece of the block: the input, and the layer the digits roll on. */
function Value({ input, text, value, disabled, readOnly, scrubbing, valueRef }: ValueProps) {
  const { size, step } = useNumberField();
  const overlay = useRef<HTMLSpanElement>(null);
  const last = useRef<Roller>({ text, at: 0 });

  useLayoutEffect(() => {
    valueRef.current = value;
  });

  useLayoutEffect(() => {
    const layer = overlay.current;
    const field = layer?.parentElement?.querySelector('input');
    const pending = step.current;
    const before = last.current;
    if (!layer || !field || before.text === text) return;
    step.current = null;
    const now = performance.now();
    last.current = { text, at: pending ? now : 0 };
    settle(layer, field);
    // Held down, the steps come faster than anyone can watch, so they just change.
    // Splitting right-to-left words into characters would break them apart.
    if (!pending || now - before.at < 120 || prefersReducedMotion()) return;
    if (/[\u0590-\u08ff]/.test(text) || field.scrollWidth > field.clientWidth) return;
    roll(layer, field, before.text, text, pending.direction);
  }, [text, step]);

  return (
    <span
      data-slot="number-field-value"
      data-disabled={disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-scrubbing={scrubbing ? '' : undefined}
      className={cn(
        // Proportional figures: tabular ones also widen the comma and the point.
        'relative flex min-w-0 flex-1 overflow-hidden text-sm sn-well [font-kerning:none] pointer-coarse:text-base',
        '[transition:border-radius_var(--spring-loose),background-color_120ms,border-color_120ms]',
        // While it is scrubbed, the value comes loose from the block.
        'data-scrubbing:rounded-xl data-scrubbing:border-ring motion-reduce:transition-none',
        { sm: 'h-8 rounded-md', default: 'h-9', lg: 'h-11 text-base' }[size],
      )}
    >
      <input {...input} />
      <span
        ref={overlay}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden px-2"
      />
    </span>
  );
}

export interface NumberFieldInputProps extends Omit<NumberFieldPrimitive.Input.Props, 'className'> {
  className?: string;
}

/** The value itself. It accepts typing, pasting and arrow keys in the reader’s own number format. */
function NumberFieldInput({ className, onKeyDown, ...props }: NumberFieldInputProps) {
  const { labels, min, max } = useNumberField();
  const value = useRef<number | null>(null);
  return (
    <NumberFieldPrimitive.Input
      data-slot="number-field-input"
      aria-roledescription={labels.roleDescription}
      className={cn(
        'w-full min-w-0 bg-transparent px-2 text-center placeholder:text-muted-foreground focus-visible:outline-none', // lint-ok: outline - the well around it draws the ring
        'disabled:cursor-not-allowed',
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const up = event.key === 'ArrowUp' || event.key === 'PageUp';
        const down = event.key === 'ArrowDown' || event.key === 'PageDown';
        const current = value.current;
        if (current === null) return;
        if (up && max !== undefined && current >= max) resist(event.currentTarget, 1);
        if (down && min !== undefined && current <= min) resist(event.currentTarget, -1);
      }}
      render={(input, state) => (
        <Value
          input={input}
          text={state.inputValue}
          value={state.value}
          disabled={state.disabled}
          readOnly={state.readOnly}
          scrubbing={state.scrubbing}
          valueRef={value}
        />
      )}
      {...props}
    />
  );
}

export interface NumberFieldScrubAreaProps extends Omit<NumberFieldPrimitive.ScrubArea.Props, 'className'> {
  className?: string;
}

/** A label you can drag sideways to change the value. Put it above the group. */
function NumberFieldScrubArea({ className, children, ...props }: NumberFieldScrubAreaProps) {
  return (
    <NumberFieldPrimitive.ScrubArea
      data-slot="number-field-scrub-area"
      className={cn('w-fit cursor-ew-resize text-sm leading-5 font-medium select-none *:cursor-ew-resize', className)}
      {...props}
    >
      {children}
      <NumberFieldPrimitive.ScrubAreaCursor
        data-slot="number-field-scrub-cursor"
        className="z-50 grid size-6 place-items-center rounded-md border border-transparent bg-foreground text-background"
      >
        <MoveHorizontalIcon aria-hidden="true" className="size-4" />
      </NumberFieldPrimitive.ScrubAreaCursor>
    </NumberFieldPrimitive.ScrubArea>
  );
}

export {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
};
