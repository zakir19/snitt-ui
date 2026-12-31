'use client';

import { Toggle as TogglePrimitive } from '@base-ui/react/toggle';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.ts';

export type ToggleVariant = 'solid' | 'primary' | 'outline';
export type ToggleSize = 'sm' | 'default' | 'lg';

const toggleVariants = cva(
  [
    'sn-press sn-focus sn-target group/toggle relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent font-medium whitespace-nowrap text-secondary-foreground select-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    // The block is a layer behind the label, so the ink can land between the two.
    'before:absolute before:-inset-px before:-z-2 before:rounded-[inherit] before:transition-[background-color] before:duration-150 forced-colors:before:hidden',
    'data-pressed:sn-loose forced-colors:data-pressed:text-[HighlightText]',
    // Turning on, the label changes colour in the same frame as the ink lands. Fading
    // from one to the other would pass through grey text on grey. A name that is not a
    // property stands where `color` was, so the press timings keep their places.
    'motion-safe:data-pressed:[transition-property:background-color,border-color,--sn-instant,opacity,border-radius,translate,scale]',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        solid: 'before:bg-block hover:before:bg-block-hover data-pressed:text-background',
        primary: 'before:bg-block hover:before:bg-block-hover data-pressed:text-primary-foreground',
        // The layer behind the label covers the button's own border, so it draws the edge.
        outline:
          'text-foreground before:border before:border-input before:bg-card hover:before:bg-accent data-pressed:text-background data-pressed:before:border-transparent',
      } satisfies Record<ToggleVariant, string>,
      size: {
        sm: 'h-8 min-w-8 gap-1.5 px-2.5 text-sm',
        default: 'h-9 min-w-9 gap-2 px-3 text-sm',
        lg: 'h-11 min-w-11 gap-2 px-4 text-base',
      } satisfies Record<ToggleSize, string>,
    },
    defaultVariants: { variant: 'solid', size: 'default' },
  },
);

const INK: Record<ToggleVariant, string> = {
  solid: 'bg-foreground',
  primary: 'bg-primary',
  outline: 'bg-foreground',
};

// A real element rather than `::after`, which the touch target needs for itself.
// Going off is quick. Coming on is a spring: the ink lands while the corners let go.
const inkStyles = [
  'pointer-events-none absolute -inset-px -z-1 scale-90 rounded-[inherit] opacity-0 forced-colors:hidden',
  '[transition:scale_140ms_var(--ease-snap),opacity_140ms_var(--ease-snap),border-radius_var(--spring-loose)]',
  'group-data-pressed/toggle:scale-100 group-data-pressed/toggle:opacity-100',
  'motion-safe:group-data-pressed/toggle:[transition:scale_var(--spring-pop),border-radius_var(--spring-loose)]',
  'motion-reduce:scale-100 motion-reduce:[transition:opacity_120ms]',
];

export interface ToggleProps extends Omit<TogglePrimitive.Props<string>, 'className'> {
  /**
   * `solid` turns to ink when on. `primary` turns to your brand colour, for a
   * choice that is saved. `outline` has an edge while it is off.
   * @default 'solid'
   */
  variant?: ToggleVariant;
  /**
   * Height of the button. The same sizes as `ToggleGroup`.
   * @default 'default'
   */
  size?: ToggleSize;
  className?: string;
}

/** A button that stays on until it is pressed again. Without text it needs an `aria-label`. */
function Toggle({ variant = 'solid', size, className, children, ...props }: ToggleProps) {
  return (
    <TogglePrimitive data-slot="toggle" className={cn(toggleVariants({ variant, size }), className)} {...props}>
      <span aria-hidden="true" data-slot="toggle-ink" className={cn(inkStyles, INK[variant])} />
      {children}
    </TogglePrimitive>
  );
}

export { Toggle, toggleVariants };
