'use client';

/**
 * The box you type a date or a time into, part by part. `DateField`, `TimeField`
 * and `TimePicker` share it, so they look, move and validate the same way.
 *
 * React Aria edits the parts. A real, visually hidden `<input>` holds the ISO
 * value: it is what `Field` labels and validates and what a form sends.
 */
import { Field as FieldPrimitive } from '@base-ui/react/field';
import { cva } from 'class-variance-authority';
import { useEffect, useRef, useState, type FocusEvent, type ReactNode, type Ref, useMemo } from 'react';
import {
  DateField as AriaDateField,
  DateInput,
  DateSegment,
  I18nProvider,
  TimeField as AriaTimeField,
} from 'react-aria-components';
import { createPortal } from 'react-dom';
import { isComposing } from '../../lib/keys.ts';
import { cn } from '../../lib/utils.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type FieldSize = 'sm' | 'default' | 'lg';

const defaultLabels = { incomplete: 'Fill in every part, or clear them all.' };

const boxVariants = cva('sn-well relative flex w-full min-w-0 items-stretch text-sm pointer-coarse:text-base', {
  variants: {
    size: {
      sm: 'h-8 rounded-md [--inset:--spacing(2)]',
      default: 'h-9 [--inset:--spacing(2.5)]',
      lg: 'h-11 text-base [--inset:--spacing(3)]',
    } satisfies Record<FieldSize, string>,
  },
  defaultVariants: { size: 'default' },
});

const segmentStyles = [
  'rounded-md px-1 py-0.5 text-center leading-5 whitespace-pre tabular-nums caret-transparent select-none',
  'outline-none', // lint-ok: outline - the ink block is the focus mark here, and the box around it has the ring
  // 24px each way, so every part is a target on its own.
  'h-6 min-w-6 data-[type=literal]:min-w-0 data-[type=year]:min-w-[4.5ch]',
  'data-[type=literal]:px-0 data-[type=literal]:text-muted-foreground data-placeholder:text-muted-foreground',
  // Before the gliding piece is there, the part draws its own ink.
  '[:where(:not([data-gliding]))>&]:data-focused:bg-foreground [:where(:not([data-gliding]))>&]:data-focused:text-background',
  'forced-colors:data-focused:bg-[Highlight] forced-colors:data-focused:text-[HighlightText] forced-colors:data-focused:forced-color-adjust-none',
];

const RIGHT_TO_LEFT = /^(?:ar|ckb|dv|fa|he|ps|sd|ug|ur|yi)\b/;

type ControlProps = Record<string, unknown> & { ref?: Ref<HTMLInputElement> };

export interface SegmentedProps {
  kind: 'date' | 'time';
  /** The ISO text, or null while it is empty or half typed. */
  value: string | null;
  setValue: (value: string | null) => void;
  /** What a form reset goes back to. */
  resetValue: string | null;
  /** The value as React Aria's own date or time object. */
  aria: Record<string, unknown>;
  /** Turns what React Aria reports back into ISO text. */
  write: (value: never) => string;
  nativeType: 'date' | 'datetime-local' | 'time';
  min?: string;
  max?: string;
  /** Seconds, for the hidden input. */
  nativeStep?: number;
  /** Why this complete value cannot be used, or an empty string. */
  problem: string;
  size?: FieldSize;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  name?: string;
  form?: string;
  id?: string;
  autoFocus?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  className?: string;
  slot: string;
  boxRef?: Ref<HTMLDivElement>;
  /** A button at the end of the box. As a function it is told whether a `Field` turned the box off. */
  end?: ReactNode | ((disabled: boolean) => ReactNode);
  /** Focus moving into here has not left the field, such as into its own popup. */
  popupSelector?: string;
  onKeyDownCapture?: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}

const yearLabels = { year: 'Write the year with four digits.' };

/**
 * A year is typed one digit at a time, so `0002` and `0202` turn up on the way to
 * `2026`. Those stay in the field, and nobody is told until the year has four digits.
 * Gives back what the field shows, its setter, and why that cannot be sent yet.
 */
export function useWholeYear(value: string | null, setValue: (value: string | null) => void) {
  const labels = useLabels('date-field', yearLabels);
  const [typing, setTyping] = useState<{ text: string; over: string | null } | null>(null);
  // A new value from outside wins over a half typed year.
  if (typing && typing.over !== value) setTyping(null);
  const held = typing && typing.over === value ? typing.text : null;
  const type = (next: string | null): void => {
    const short = next !== null && next < '1000';
    setTyping(short ? { text: next, over: value } : null);
    if (!short) setValue(next);
  };
  return [held ?? value, type, held === null ? '' : labels.year] as const;
}

export function SegmentedField({ disabled, required, name, form, id, min, max, nativeStep, ...props }: SegmentedProps) {
  return (
    <FieldPrimitive.Control
      value={props.value ?? ''}
      name={name}
      id={id}
      disabled={disabled}
      {...({
        required,
        form,
        min,
        max,
        step: nativeStep,
        'aria-label': props['aria-label'],
        'aria-describedby': props['aria-describedby'],
        ...(props['aria-labelledby'] ? { 'aria-labelledby': props['aria-labelledby'] } : null),
      } as object)}
      render={(control) => <Box {...props} control={control as unknown as ControlProps} />}
    />
  );
}

type BoxProps = Omit<SegmentedProps, 'disabled' | 'required' | 'name' | 'form' | 'id' | 'min' | 'max' | 'nativeStep'> & {
  control: ControlProps;
};

function Box({
  control,
  kind,
  value,
  setValue,
  resetValue,
  aria,
  write,
  nativeType,
  problem,
  size,
  readOnly,
  invalid,
  autoFocus,
  className,
  slot,
  boxRef,
  end,
  popupSelector,
  onKeyDownCapture,
}: BoxProps) {
  const locale = useLocale();
  const labels = useLabels('date-field', defaultLabels);
  const input = useRef<HTMLInputElement | null>(null);
  const [group, setGroup] = useState<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  // Half typed parts live inside React Aria. A new key is how a reset clears them.
  const [round, setRound] = useState(0);

  const { ref: controlRef, onFocus, onBlur, ...rest } = control;
  const attach = useMemo(() => mergeRefs(input, controlRef), [controlRef]);

  // Child effects run before the Field's own, so it sees the message when it validates.
  // React Aria keeps reporting the old value while one part is blank. Once the
  // person has left it like that, the form must not send what they cannot see.
  const [partial, setPartial] = useState(false);
  const message = problem || (partial ? labels.incomplete : '');
  useEffect(() => {
    input.current?.setCustomValidity(message);
  }, [message]);
  const checkParts = (): void => {
    const gap = value !== null && group?.querySelector('[role="spinbutton"][data-placeholder]') != null;
    setPartial(gap);
    input.current?.setCustomValidity(problem || (gap ? labels.incomplete : ''));
  };

  const reset = useRef({ setValue, resetValue });
  useEffect(() => {
    reset.current = { setValue, resetValue };
  });
  useEffect(() => {
    const owner = input.current?.form;
    if (!owner) return;
    const restore = (event: Event): void => {
      if (event.defaultPrevented) return;
      reset.current.setValue(reset.current.resetValue);
      setRound((current) => current + 1);
    };
    owner.addEventListener('reset', restore);
    return () => owner.removeEventListener('reset', restore);
  }, []);

  const outside = (node: EventTarget | null, box: HTMLElement): boolean =>
    !(node instanceof Element && (box.contains(node) || (popupSelector && node.closest(popupSelector))));
  const report = (handler: unknown): void => {
    if (typeof handler === 'function') handler({ currentTarget: input.current, target: input.current, nativeEvent: {} });
  };
  const handleFocus = (event: FocusEvent<HTMLDivElement>): void => {
    if (event.target === input.current || !outside(event.relatedTarget, event.currentTarget)) return;
    setFocused(true);
    setPartial(false);
    report(onFocus);
  };
  const handleBlur = (event: FocusEvent<HTMLDivElement>): void => {
    if (event.target === input.current || !outside(event.relatedTarget, event.currentTarget)) return;
    setFocused(false);
    checkParts();
    report(onBlur);
  };

  const fieldInvalid = rest['aria-invalid'] === true || rest['aria-invalid'] === 'true';
  // A range or availability problem waits until the person has left: a year
  // being typed is out of range for three keystrokes.
  const min = rest.min as string | undefined;
  const max = rest.max as string | undefined;
  const outOfRange = value !== null && ((min !== undefined && value < min) || (max !== undefined && value > max));
  const showInvalid = Boolean(invalid) || fieldInvalid || (!focused && (outOfRange || (value !== null && message !== '')));
  const off = Boolean(rest.disabled);

  const Root = (kind === 'date' ? AriaDateField : AriaTimeField) as typeof AriaDateField;
  const direction = RIGHT_TO_LEFT.test(locale) ? 'rtl' : 'ltr';

  return (
    <div
      ref={boxRef}
      data-slot={slot}
      data-invalid={showInvalid || undefined}
      data-disabled={off || undefined}
      data-readonly={readOnly || undefined}
      className={cn(boxVariants({ size }), className)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDownCapture={(event) => {
        onKeyDownCapture?.(event);
        const target = event.target as HTMLElement;
        if (event.key !== 'Enter' || isComposing(event) || target.getAttribute('role') !== 'spinbutton') return;
        // The parts are not inputs, so the browser would not submit by itself.
        event.preventDefault();
        event.stopPropagation();
        checkParts();
        input.current?.form?.requestSubmit();
      }}
    >
      <I18nProvider locale={locale}>
        <Root
          key={round}
          {...(aria as object)}
          className="contents"
          validationBehavior="aria"
          shouldForceLeadingZeros
          isDisabled={off}
          isReadOnly={readOnly}
          isRequired={Boolean(rest.required)}
          isInvalid={showInvalid}
          autoFocus={autoFocus}
          aria-label={rest['aria-label'] as string | undefined}
          aria-labelledby={rest['aria-labelledby'] as string | undefined}
          aria-describedby={rest['aria-describedby'] as string | undefined}
          onChange={(next) => setValue(next ? write(next as never) : null)}
        >
          <DateInput
            ref={setGroup}
            dir={direction}
            data-slot={`${slot}-parts`}
            className={cn(
              'relative isolate flex min-w-0 flex-1 cursor-text items-center overflow-clip px-(--inset) in-data-disabled:cursor-not-allowed',
              direction === 'ltr' && 'rtl:justify-end',
            )}
          >
            {(segment) => <DateSegment segment={segment} data-slot={`${slot}-part`} className={cn(segmentStyles)} />}
          </DateInput>
        </Root>
      </I18nProvider>
      {/* The piece of ink under the part you are in. It travels on to the next one as you type. */}
      {group ? createPortal(<Glider match="[data-focused]" invert />, group) : null}
      {typeof end === 'function' ? end(off) : end}
      <input
        {...rest}
        ref={attach}
        type={nativeType}
        aria-hidden="true"
        tabIndex={-1}
        data-slot={`${slot}-input`}
        // Only this box, not the whole value: a hidden input must not widen the page.
        className="pointer-events-none absolute inset-s-0 bottom-0 size-px opacity-0"
        onFocus={() => group?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus()}
      />
    </div>
  );
}
