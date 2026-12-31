'use client';

/**
 * The part of a picker that `Field` and a form see: a visually hidden input that
 * holds the value, gets the label and the error, and passes both on to what the
 * person sees.
 */
import { Field as FieldPrimitive } from '@base-ui/react/field';
import { useEffect, useRef, type FocusEvent, type ReactNode, type Ref, useMemo } from 'react';
import { mergeRefs } from '../../lib/refs.ts';

export interface Seen {
  'aria-label': string | undefined;
  'aria-labelledby': string | undefined;
  'aria-describedby': string | undefined;
  invalid: boolean;
  disabled: boolean;
  /** Put these on the element around everything visible. */
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
}

export interface HiddenControlProps {
  value: string;
  name?: string;
  form?: string;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  /** Why the value cannot be sent, or an empty string. */
  problem: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** A form reset was asked for. */
  onReset: () => void;
  /** Focus has come to or gone from the whole picker, its popup included. */
  onFocusedChange?: (focused: boolean) => void;
  /** Where the label sends the focus, inside what is visible. */
  target: string;
  children: (seen: Seen) => ReactNode;
}

type ControlProps = Record<string, unknown> & { ref?: Ref<HTMLInputElement> };

export function HiddenControl({ value, name, form, id, required, disabled, ...props }: HiddenControlProps) {
  return (
    <FieldPrimitive.Control
      value={value}
      name={name}
      id={id}
      disabled={disabled}
      {...({
        required,
        form,
        'aria-label': props['aria-label'],
        'aria-describedby': props['aria-describedby'],
        ...(props['aria-labelledby'] ? { 'aria-labelledby': props['aria-labelledby'] } : null),
      } as object)}
      render={(control) => <Shell {...props} control={control as unknown as ControlProps} />}
    />
  );
}

type ShellProps = Omit<HiddenControlProps, 'value' | 'name' | 'form' | 'id' | 'required' | 'disabled'> & {
  control: ControlProps;
};

function Shell({ control, invalid, problem, onReset, onFocusedChange, target, children }: ShellProps) {
  const input = useRef<HTMLInputElement | null>(null);
  const shown = useRef<HTMLDivElement>(null);
  const { ref: controlRef, onFocus, onBlur, ...rest } = control;
  const attach = useMemo(() => mergeRefs(input, controlRef), [controlRef]);

  useEffect(() => {
    input.current?.setCustomValidity(problem);
  }, [problem]);

  const reset = useRef(onReset);
  useEffect(() => {
    reset.current = onReset;
  });
  useEffect(() => {
    const owner = input.current?.form;
    if (!owner) return;
    const restore = (event: Event): void => {
      if (!event.defaultPrevented) reset.current();
    };
    owner.addEventListener('reset', restore);
    return () => owner.removeEventListener('reset', restore);
  }, []);

  /** Moving between the field and its own calendar is not leaving. */
  const outside = (event: FocusEvent<HTMLElement>): boolean => {
    const other = event.relatedTarget;
    return !(other instanceof Element && (event.currentTarget.contains(other) || other.closest('[data-picker-popup]')));
  };
  const report = (handler: unknown): void => {
    if (typeof handler === 'function') handler({ currentTarget: input.current, target: input.current, nativeEvent: {} });
  };

  return (
    <div ref={shown} className="contents">
      {/* The two handlers read the input when focus moves, never while rendering. */}
      {/* eslint-disable-next-line react/refs */}
      {children({
        'aria-label': rest['aria-label'] as string | undefined,
        'aria-labelledby': rest['aria-labelledby'] as string | undefined,
        'aria-describedby': rest['aria-describedby'] as string | undefined,
        invalid: Boolean(invalid) || rest['aria-invalid'] === true || rest['aria-invalid'] === 'true',
        disabled: Boolean(rest.disabled),
        onFocus: (event) => {
          if (event.target === input.current || !outside(event)) return;
          onFocusedChange?.(true);
          report(onFocus);
        },
        onBlur: (event) => {
          if (event.target === input.current || !outside(event)) return;
          onFocusedChange?.(false);
          report(onBlur);
        },
      })}
      <input
        {...rest}
        ref={attach}
        aria-hidden="true"
        tabIndex={-1}
        data-slot="date-picker-input"
        // It has to stay editable to the browser, or the form would not check it.
        onChange={() => {}}
        className="pointer-events-none absolute size-px opacity-0"
        onFocus={() => shown.current?.querySelector<HTMLElement>(target)?.focus()}
      />
    </div>
  );
}
