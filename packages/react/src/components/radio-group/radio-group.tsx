'use client';

import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { useCallback, useMemo, useRef, useState } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

export interface RadioGroupProps<Value = string> extends Omit<RadioGroupPrimitive.Props<Value>, 'className'> {
  /**
   * `horizontal` puts the options in a row that wraps. Arrow keys work either way.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

/** One answer out of a few, all of them in view. */
function RadioGroup<Value = string>({
  orientation = 'vertical',
  className,
  value,
  defaultValue,
  onValueChange,
  ref,
  ...props
}: RadioGroupProps<Value>) {
  // `null` is “nothing chosen yet”: Base UI takes `undefined` to mean it owns the value.
  const [own, setOwn] = useState<Value>(defaultValue ?? (null as Value));
  const initial = useRef(own);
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
  return (
    <RadioGroupPrimitive<Value>
      ref={refs}
      value={value === undefined ? own : value}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setOwn(() => next);
      }}
      data-slot="radio-group"
      data-orientation={orientation}
      className={cn(
        'snitt-radio-group min-w-0',
        orientation === 'horizontal' ? 'flex flex-wrap items-start gap-x-6 gap-y-3' : 'grid gap-3',
        className,
      )}
      {...props}
    />
  );
}

export interface RadioGroupItemProps<Value = string> extends Omit<RadioPrimitive.Root.Props<Value>, 'className' | 'children'> {
  className?: string;
}

/** One option. Put it in an inline `Field` with its label. */
function RadioGroupItem<Value = string>({ className, ...props }: RadioGroupItemProps<Value>) {
  return (
    <RadioPrimitive.Root<Value>
      data-slot="radio-group-item"
      className={cn(
        'sn-focus sn-target relative isolate inline-block size-5 shrink-0 cursor-pointer rounded-full border border-input bg-card align-middle select-none',
        '[transition:scale_var(--spring-pop),border-color_120ms] group-data-[orientation=inline]/field:mt-0!',
        'not-data-disabled:not-data-readonly:active:scale-88 active:duration-90 motion-reduce:scale-100!',
        '[[data-slot=field]:has(>label:active)_&:not([data-disabled],[data-readonly])]:scale-88 [label:active_&:not([data-disabled],[data-readonly])]:scale-88',
        'before:absolute before:-inset-px before:-z-1 before:scale-40 before:rounded-full before:bg-primary before:opacity-0 before:[transition:scale_140ms_var(--ease-snap),opacity_100ms] motion-reduce:before:scale-100',
        'data-checked:border-primary data-checked:before:scale-100 data-checked:before:opacity-100 data-checked:before:[transition:scale_var(--spring-pop),opacity_60ms]',
        'data-invalid:border-destructive-edge',
        'data-readonly:cursor-default data-disabled:cursor-not-allowed data-disabled:opacity-50',
        'forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight]',
        className,
      )}
      {...props}
    >
      {/* A window the size of the circle, so the dot can come in over its edge. */}
      <span aria-hidden="true" className="pointer-events-none absolute -inset-px grid place-items-center overflow-hidden rounded-full">
        <span data-slot="radio-group-dot" className="snitt-radio-dot size-2 rounded-full bg-primary-foreground forced-colors:bg-[HighlightText]" />
      </span>
    </RadioPrimitive.Root>
  );
}

export { RadioGroup, RadioGroupItem };
