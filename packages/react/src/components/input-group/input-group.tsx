'use client';

import { Input as InputPrimitive } from '@base-ui/react/input';
import { cva } from 'class-variance-authority';
import type { ComponentProps, MouseEvent as ReactMouseEvent } from 'react';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';

export type InputGroupSize = 'sm' | 'default' | 'lg';

export interface InputGroupProps extends ComponentProps<'div'> {
  /**
   * Smallest height of the group. Match it to the fields beside it.
   * @default 'default'
   */
  size?: InputGroupSize;
}

/** Controls keep their own press. Anywhere else on the group goes to the input. */
function focusInput(event: ReactMouseEvent<HTMLDivElement>): void {
  const group = event.currentTarget;
  const target = event.target as Element;
  // A popup opened from an addon is elsewhere in the page, though its presses still arrive here.
  if (event.button !== 0 || !group.contains(target)) return;
  // Something focusable around the group, such as a dialog, is not a control inside it.
  const control = target.closest('input, textarea, button, a, select, [tabindex]');
  if (control && control !== group && group.contains(control)) return;
  const input =
    group.querySelector<HTMLElement>('[data-slot=input-group-input], [data-slot=input-group-textarea]') ??
    group.querySelector<HTMLElement>('input:not([type=hidden], [aria-hidden=true]), textarea');
  if (!input) return;
  event.preventDefault();
  input.focus();
}

/** One field with things inside it: a unit, an icon, a button. */
function InputGroup({ size = 'default', className, onMouseDown, ...props }: InputGroupProps) {
  return (
    <div
      role="group"
      data-slot="input-group"
      data-size={size}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        if (!event.defaultPrevented) focusInput(event);
      }}
      className={cn(
        'group/input-group relative isolate flex w-full min-w-0 cursor-text flex-wrap items-center text-sm sn-well pointer-coarse:text-base',
        // Only the typing area counts, not a checkbox in an addon, which also matches `:read-only`.
        'has-[>input:disabled,>textarea:disabled]:cursor-not-allowed has-[>input:disabled,>textarea:disabled]:border-border has-[>input:disabled,>textarea:disabled]:bg-muted has-[>input:disabled,>textarea:disabled]:text-muted-foreground',
        'has-[>input:read-only:not(:disabled),>textarea:read-only:not(:disabled)]:bg-muted',
        { sm: 'min-h-8 rounded-md', default: 'min-h-9', lg: 'min-h-11 text-base' }[size],
        className,
      )}
      {...props}
    />
  );
}

// The sizes are one pixel short of the group, which has an edge around them.
const control =
  'order-0 min-w-0 bg-transparent px-3 placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed group-has-[>[data-align=inline-end]]/input-group:pe-2 group-has-[>[data-align=inline-start]]/input-group:ps-1.5'; // lint-ok: outline - the well around it draws the ring

export interface InputGroupInputProps extends Omit<InputPrimitive.Props, 'className' | 'size'> {
  className?: string;
}

/** The input inside the group. Inside a `Field` it gets the label and error. */
function InputGroupInput({ className, ...props }: InputGroupInputProps) {
  return (
    <InputPrimitive
      data-slot="input-group-input"
      className={cn(
        control,
        'h-[calc(--spacing(9)-2px)] flex-1 basis-0 group-data-[size=lg]/input-group:h-[calc(--spacing(11)-2px)] group-data-[size=sm]/input-group:h-[calc(--spacing(8)-2px)]',
        className,
      )}
      {...props}
    />
  );
}

export interface InputGroupTextareaProps extends Omit<ComponentProps<'textarea'>, 'className'> {
  className?: string;
  /** Called with the text on every change. */
  onValueChange?: InputPrimitive.Props['onValueChange'];
}

/** Several lines inside the group. It grows with what is written. */
function InputGroupTextarea({ className, ...props }: InputGroupTextareaProps) {
  // Everything goes through Base UI, so the Field knows the id, the value and whether it is disabled.
  return (
    <InputPrimitive
      data-slot="input-group-textarea"
      render={<textarea />}
      className={cn(control, 'field-sizing-content max-h-60 min-h-16 basis-full resize-none py-2.5', className)}
      {...(props as InputPrimitive.Props)}
    />
  );
}

export type InputGroupAlign = 'inline-start' | 'inline-end' | 'block-start' | 'block-end';

const addonVariants = cva(
  [
    'relative isolate flex min-w-0 shrink-0 items-center gap-1.5 text-muted-foreground select-none',
    '[&>svg]:size-4 [&>svg]:shrink-0',
    // Icons lean towards what is being typed.
    '[&>svg]:[transition:translate_var(--spring-press),scale_var(--spring-press),color_120ms] motion-reduce:[&>svg]:[transition:color_120ms]',
    'group-has-[input:focus-visible,textarea:focus-visible]/input-group:[&>svg]:text-foreground active:[&>svg]:scale-90',
  ],
  {
    variants: {
      align: {
        'inline-start':
          '-order-1 ps-3 has-[>button]:ps-1 group-has-[input:focus-visible]/input-group:[&>svg]:translate-x-0.5 rtl:group-has-[input:focus-visible]/input-group:[&>svg]:-translate-x-0.5',
        'inline-end':
          'order-1 pe-3 has-[>button]:pe-1 group-has-[input:focus-visible]/input-group:[&>svg]:-translate-x-0.5 rtl:group-has-[input:focus-visible]/input-group:[&>svg]:translate-x-0.5',
        'block-start': '-order-2 basis-full flex-wrap px-3 pt-2.5 has-[>button]:px-2 has-[>button]:pt-1.5',
        'block-end': 'order-2 basis-full flex-wrap px-3 pb-2.5 has-[>button]:px-2 has-[>button]:pb-1.5',
      } satisfies Record<InputGroupAlign, string>,
    },
  },
);

/**
 * A text addon is cut loose from the typing area while you type: a slab slides
 * in under it from the outer edge, and folds away faster than it came.
 */
const slab = [
  'has-data-[slot=input-group-text]:self-stretch has-data-[slot=input-group-text]:px-2.5',
  // A long prefix is cut short before it can push the input out of the field.
  'has-data-[slot=input-group-text]:max-w-[45%]',
  'before:pointer-events-none before:absolute before:inset-0.5 before:-z-1 before:hidden before:rounded-[3px] before:bg-secondary before:opacity-0 has-data-[slot=input-group-text]:before:block',
  // It is uncovered by clipping, not moved: a moved slab would stick out past the field.
  'before:[transition:opacity_100ms,clip-path_120ms_var(--ease-snap)] motion-reduce:before:[clip-path:none]!',
  'group-has-[input:focus-visible]/input-group:text-secondary-foreground group-has-[input:focus-visible]/input-group:before:[clip-path:inset(0)]! group-has-[input:focus-visible]/input-group:before:opacity-100',
  'group-has-[input:focus-visible]/input-group:before:[transition:opacity_120ms,clip-path_var(--spring-press)]',
].join(' ');

const slabEdge: Partial<Record<InputGroupAlign, string>> = {
  'inline-start':
    'before:rounded-s-[calc(var(--radius)-3px)] before:[clip-path:inset(0_100%_0_0)] rtl:before:[clip-path:inset(0_0_0_100%)]',
  'inline-end':
    'before:rounded-e-[calc(var(--radius)-3px)] before:[clip-path:inset(0_0_0_100%)] rtl:before:[clip-path:inset(0_100%_0_0)]',
};

export interface InputGroupAddonProps extends ComponentProps<'div'> {
  /**
   * Where it sits. `inline` is beside the input, `block` above or below it.
   * @default 'inline-start'
   */
  align?: InputGroupAlign;
}

/** Holds icons, text or buttons at one side of the input. Pressing it focuses the input. */
function InputGroupAddon({ align = 'inline-start', className, ...props }: InputGroupAddonProps) {
  const edge = slabEdge[align];
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(addonVariants({ align }), edge && [slab, edge], className)}
      {...props}
    />
  );
}

export interface InputGroupButtonProps extends Omit<ButtonProps, 'size'> {
  /**
   * The `icon` sizes are square and need an `aria-label`.
   * @default 'xs'
   */
  size?: 'xs' | 'sm' | 'icon-xs' | 'icon-sm';
}

/** A small button inside the group, such as copy or send. */
function InputGroupButton({ size = 'xs', variant = 'ghost', className, ...props }: InputGroupButtonProps) {
  return (
    <Button
      data-slot="input-group-button"
      size={size}
      variant={variant}
      className={cn('rounded-[calc(var(--radius)-3px)]', className)}
      {...props}
    />
  );
}

/** A unit, a prefix or a hint, such as `https://` or `kg`. */
function InputGroupText({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="input-group-text"
      className={cn('block min-w-0 truncate has-[>svg]:flex has-[>svg]:items-center has-[>svg]:gap-1.5 [&>svg]:size-4 [&>svg]:shrink-0', className)}
      {...props}
    />
  );
}

export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea };
