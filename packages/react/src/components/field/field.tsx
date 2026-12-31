'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { Fieldset as FieldsetPrimitive } from '@base-ui/react/fieldset';
import { cva } from 'class-variance-authority';
import { CircleAlertIcon } from 'lucide-react';
import { createContext, use, type ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type FieldOrientation = 'vertical' | 'horizontal' | 'inline';

const defaultLabels = { optional: 'Optional' };

const fieldVariants = cva('group/field grid min-w-0', {
  variants: {
    orientation: {
      vertical: 'gap-1.5',
      // Label and hint at the start, the control beside them. Stacks when there is little room, unless the control is a switch.
      horizontal: [
        // With a hint under the label, the control stands beside both.
        '[--field-rows:auto] has-data-[slot=field-description]:[--field-rows:3]',
        'gap-x-6 gap-y-1 @sm/fields:grid-cols-[minmax(0,1fr)_auto] @sm/fields:items-center',
        '*:data-[slot=field-label]:col-start-1 *:data-[slot=field-description]:col-start-1',
        '@sm/fields:[&>:not([data-slot^=field-])]:col-start-2 @sm/fields:[&>:not([data-slot^=field-])]:row-start-1 @sm/fields:[&>:not([data-slot^=field-])]:row-end-(--field-rows)',
        'has-[>[data-slot=switch]]:grid-cols-[minmax(0,1fr)_auto] has-[>[data-slot=switch]]:items-center',
        '*:data-[slot=switch]:col-start-2 *:data-[slot=switch]:row-start-1 *:data-[slot=switch]:row-end-(--field-rows)',
        '*:data-[slot=field-error]:col-span-full',
      ],
      // The control first, for checkboxes, radios and switches.
      inline: [
        'grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-0.5',
        '[&>:not([data-slot^=field-])]:mt-px',
        '*:data-[slot=field-description]:col-start-2 *:data-[slot=field-error]:col-start-2',
      ],
    } satisfies Record<FieldOrientation, string | string[]>,
  },
});

export interface FieldProps extends Omit<FieldPrimitive.Root.Props, 'className'> {
  /**
   * `vertical` stacks label and control. `horizontal` puts the control beside
   * the label, for settings. `inline` puts it before the label, for checkboxes,
   * radios and switches.
   * @default 'vertical'
   */
  orientation?: FieldOrientation;
  className?: string;
}

/**
 * `Form` puts this around its fields once it has been sent successfully, so that
 * they behave as if nobody had pressed the button yet. Base UI counts submits
 * and then checks on every change, and has no way to start over. A mode it does
 * not know checks neither on change nor on blur, and submit always checks. The
 * tests of `Form` fail if a new version of Base UI stops doing that.
 */
export const FieldModeContext = createContext<FieldPrimitive.Root.Props['validationMode']>(undefined);

export const UNSUBMITTED = 'unsubmitted' as FieldPrimitive.Root.Props['validationMode'];

/** Connects one control to its label, hint and error, and tracks whether it is valid. */
function Field({ orientation = 'vertical', validationMode, className, ...props }: FieldProps) {
  const fromForm = use(FieldModeContext);
  return (
    <FieldPrimitive.Root
      data-slot="field"
      data-orientation={orientation}
      validationMode={validationMode ?? fromForm}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  );
}

export interface FieldLabelProps extends Omit<FieldPrimitive.Label.Props, 'className'> {
  /**
   * Turn this off for a control that is a button, such as a select. A real
   * `<label>` would press the button when someone clicks the text.
   * @default true
   */
  nativeLabel?: boolean;
  /**
   * Adds the word “Optional”. Mark the few optional fields instead of putting an
   * asterisk on all the others.
   * @default false
   */
  optional?: boolean;
  className?: string;
}

/** The visible name of the control. Clicking it focuses the control. */
function FieldLabel({ optional = false, nativeLabel, render, className, children, ...props }: FieldLabelProps) {
  const labels = useLabels('field', defaultLabels);
  return (
    <FieldPrimitive.Label
      data-slot="field-label"
      nativeLabel={nativeLabel}
      render={render ?? (nativeLabel === false ? <div /> : undefined)}
      className={cn(
        'w-fit text-sm leading-5 font-medium select-none data-disabled:cursor-not-allowed data-disabled:text-muted-foreground group-data-[orientation=inline]/field:font-normal',
        className,
      )}
      {...props}
    >
      {children}
      {optional ? (
        <>
          {' '}
          <span className="ms-1 font-normal text-muted-foreground">{labels.optional}</span>
        </>
      ) : null}
    </FieldPrimitive.Label>
  );
}

export interface FieldDescriptionProps extends Omit<FieldPrimitive.Description.Props, 'className'> {
  className?: string;
}

/** A hint that is read together with the label. */
function FieldDescription({ className, ...props }: FieldDescriptionProps) {
  return (
    <FieldPrimitive.Description
      data-slot="field-description"
      className={cn('text-sm leading-5 text-pretty text-muted-foreground', className)}
      {...props}
    />
  );
}

export interface FieldErrorProps extends Omit<FieldPrimitive.Error.Props, 'className'> {
  className?: string;
}

/**
 * What went wrong and how to fix it. Shows the browser’s own message until you
 * write a better one.
 */
function FieldError({ className, ...props }: FieldErrorProps) {
  return (
    <FieldPrimitive.Error
      data-slot="field-error"
      // It drops out of the control it is about. It leaves at once, so typing never waits.
      className={cn(
        'flex items-start gap-1.5 text-sm leading-5 text-pretty text-destructive-ink',
        '[transition:opacity_120ms_ease,translate_var(--spring-pop)] data-starting-style:-translate-y-1 data-starting-style:opacity-0 motion-reduce:data-starting-style:translate-y-0',
        className,
      )}
      // Also around a message from the browser or your server, which is not in `children` here.
      render={({ children, ...rest }) => (
        <div {...rest}>
          <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{children}</span>
        </div>
      )}
      {...props}
    />
  );
}

/** Stacks fields with even spacing, and lets horizontal fields react to its width. */
function FieldGroup({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="field-group" className={cn('@container/fields grid gap-5', className)} {...props} />;
}

export interface FieldSetProps extends Omit<FieldsetPrimitive.Root.Props, 'className'> {
  className?: string;
}

/** Groups controls that answer one question, such as a set of radios or an address. */
function FieldSet({ className, ...props }: FieldSetProps) {
  return (
    <FieldsetPrimitive.Root
      data-slot="field-set"
      className={cn('m-0 grid min-w-0 gap-3 border-0 p-0', className)}
      {...props}
    />
  );
}

export interface FieldLegendProps extends Omit<FieldsetPrimitive.Legend.Props, 'className'> {
  className?: string;
}

/** The question a `FieldSet` answers. */
function FieldLegend({ className, ...props }: FieldLegendProps) {
  return (
    <FieldsetPrimitive.Legend
      data-slot="field-legend"
      className={cn('text-sm leading-5 font-medium', className)}
      {...props}
    />
  );
}

export { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet };
