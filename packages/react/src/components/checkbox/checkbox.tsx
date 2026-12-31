'use client';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckboxGroup as CheckboxGroupPrimitive } from '@base-ui/react/checkbox-group';
import { createContext, use, useCallback, useMemo, useRef, useState, type ComponentProps } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

// The same three points, so the dash can bend into the tick and back.
const TICK = 'M4.75 10.5L8.25 14L15.25 6.5';
const DASH = 'M5.5 10L10 10L14.5 10';

interface MarkProps extends ComponentProps<'span'> {
  checked: boolean;
  indeterminate: boolean;
}

function Mark({ checked, indeterminate, className, ...props }: MarkProps) {
  const on = checked || indeterminate;
  const current = indeterminate ? 'dash' : 'tick';
  // The shape is remembered while the mark fades, and only bends when it was already there.
  const [last, setLast] = useState({ on, shape: current, bends: false });
  if (last.on !== on || (on && last.shape !== current)) {
    setLast({ on, shape: on ? current : last.shape, bends: last.on && on });
  }
  const path = last.shape === 'dash' ? DASH : TICK;
  return (
    <span className={cn('pointer-events-none grid size-full place-items-center', className)} {...props}>
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-5">
        <path
          // Browsers without `d` in CSS use the attribute and swap at once.
          d={path}
          style={{ d: `path("${path}")` }}
          pathLength="1"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1 2"
          data-shape={last.shape}
          data-bends={last.bends ? '' : undefined}
          className="snitt-check"
        />
      </svg>
    </span>
  );
}

export interface CheckboxProps extends Omit<CheckboxPrimitive.Root.Props, 'className' | 'children'> {
  className?: string;
}

/** A group holds the value of its boxes, so they keep none of their own. */
const GroupContext = createContext(false);

/** A box to tick. Use it for choices that take effect when a form is saved. */
function Checkbox({ className, checked, defaultChecked, onCheckedChange, ref, ...props }: CheckboxProps) {
  const grouped = use(GroupContext);
  const [own, setOwn] = useState(defaultChecked ?? false);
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
  const refs = useMemo(() => mergeRefs<HTMLElement>(watchForm, ref), [watchForm, ref]);
  return (
    <CheckboxPrimitive.Root
      ref={refs}
      checked={grouped ? checked : (checked ?? own)}
      defaultChecked={grouped ? defaultChecked : undefined}
      onCheckedChange={(next, details) => {
        onCheckedChange?.(next, details);
        if (!details.isCanceled) setOwn(next);
      }}
      data-slot="checkbox"
      className={cn(
        'sn-focus sn-target relative isolate inline-block size-5 shrink-0 cursor-pointer rounded-sm border border-input bg-card align-middle text-primary-foreground select-none',
        '[transition:scale_var(--spring-pop),border-color_120ms] group-data-[orientation=inline]/field:mt-0!',
        // It gives under the finger, also when the finger is on its label.
        'not-data-disabled:not-data-readonly:active:scale-88 active:duration-90 motion-reduce:scale-100!',
        '[[data-slot=field]:has(>label:active)_&:not([data-disabled],[data-readonly])]:scale-88 [label:active_&:not([data-disabled],[data-readonly])]:scale-88',
        // The fill grows from the middle, then the mark is drawn on it.
        'before:absolute before:-inset-px before:-z-1 before:scale-40 before:rounded-[inherit] before:bg-primary before:opacity-0 before:[transition:scale_140ms_var(--ease-snap),opacity_100ms] motion-reduce:before:scale-100',
        'data-checked:border-primary data-checked:before:scale-100 data-checked:before:opacity-100 data-checked:before:[transition:scale_var(--spring-pop),opacity_60ms]',
        'data-indeterminate:border-primary data-indeterminate:before:scale-100 data-indeterminate:before:opacity-100 data-indeterminate:before:[transition:scale_var(--spring-pop),opacity_60ms]',
        'data-invalid:border-destructive-edge',
        'data-readonly:cursor-default data-disabled:cursor-not-allowed data-disabled:opacity-50',
        'forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-indeterminate:border-[Highlight] forced-colors:data-indeterminate:bg-[Highlight] forced-colors:data-indeterminate:text-[HighlightText]',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        keepMounted
        data-slot="checkbox-indicator"
        className="absolute -inset-px"
        render={(indicator, state) => <Mark {...indicator} checked={state.checked} indeterminate={state.indeterminate} />}
      />
    </CheckboxPrimitive.Root>
  );
}

export interface CheckboxGroupProps extends Omit<CheckboxGroupPrimitive.Props, 'className'> {
  className?: string;
}

/**
 * Checkboxes that answer one question and share one value. With `allValues`, a
 * checkbox marked `parent` ticks and clears them all.
 */
function CheckboxGroup({ className, value, defaultValue, onValueChange, ref, ...props }: CheckboxGroupProps) {
  const [own, setOwn] = useState(defaultValue ?? []);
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
    <GroupContext value>
      <CheckboxGroupPrimitive
        ref={refs}
        data-slot="checkbox-group"
        className={cn('grid min-w-0 gap-3', className)}
        value={value ?? own}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (!details.isCanceled) setOwn(next);
        }}
        {...props}
      />
    </GroupContext>
  );
}

export { Checkbox, CheckboxGroup };
