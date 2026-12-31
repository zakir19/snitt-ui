'use client';

import { Toggle as TogglePrimitive } from '@base-ui/react/toggle';
import { ToggleGroup as ToggleGroupPrimitive } from '@base-ui/react/toggle-group';
import { cva } from 'class-variance-authority';
import { createContext, use, useMemo, type ReactNode } from 'react';
import { cn } from '../../lib/utils.ts';

export type ToggleGroupSize = 'sm' | 'default' | 'lg';

const itemVariants = cva(
  [
    'sn-press sn-focus sn-target relative inline-flex min-w-0 cursor-pointer items-center justify-center rounded-lg border border-transparent font-medium whitespace-nowrap text-secondary-foreground select-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    // The block itself is a layer behind the text, so the chosen piece can slide in between.
    'before:absolute before:-inset-px before:-z-2 before:rounded-[inherit] before:bg-block before:transition-[background-color,scale,opacity] before:duration-150 hover:before:bg-block-hover',
    'data-pressed:sn-loose data-pressed:text-primary-foreground data-pressed:before:bg-primary forced-colors:data-pressed:text-[HighlightText]',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      size: {
        sm: 'h-8 min-w-8 gap-1.5 px-2.5 text-sm',
        default: 'h-9 min-w-9 gap-2 px-3 text-sm',
        lg: 'h-11 min-w-11 gap-2 px-4 text-base',
      } satisfies Record<ToggleGroupSize, string>,
    },
  },
);

// Truncation sits on the words: `overflow: hidden` on the option would also clip
// the block behind it, which reaches over its border.
const label = (children: ReactNode): ReactNode =>
  typeof children === 'string' ? <span className="min-w-0 truncate">{children}</span> : children;

const ToggleGroupContext = createContext<{ size: ToggleGroupSize; chosen?: string }>({ size: 'default' });

export interface ToggleGroupProps extends Omit<ToggleGroupPrimitive.Props, 'className'> {
  /**
   * Height of every option in the group.
   * @default 'default'
   */
  size?: ToggleGroupSize;
  className?: string;
}

/**
 * Things that are on or off, cut from one block. The ones that are on come loose
 * from it. For one choice out of a few, use `SegmentedControl`.
 */
function ToggleGroup({
  size = 'default',
  orientation = 'horizontal',
  multiple = false,
  className,
  children,
  ...props
}: ToggleGroupProps) {
  // Tab has to land on an option that is on, and Base UI starts at the first one.
  const chosen = (props.value ?? props.defaultValue)?.[0];
  const style = useMemo(() => ({ size, chosen }), [size, chosen]);
  return (
    <ToggleGroupContext value={style}>
      <ToggleGroupPrimitive
        data-slot="toggle-group"
        orientation={orientation}
        multiple={multiple}
        className={cn('relative isolate w-fit max-w-full', orientation === 'vertical' ? 'sn-cut-y' : 'sn-cut-x', className)}
        {...props}
      >
        {children}
      </ToggleGroupPrimitive>
    </ToggleGroupContext>
  );
}

export interface ToggleGroupItemProps extends Omit<TogglePrimitive.Props<string>, 'className' | 'value'> {
  /** What the group reports when this one is on. */
  value: string;
  className?: string;
}

/** One option. Without visible text it needs an `aria-label`. */
function ToggleGroupItem({ className, children, ...props }: ToggleGroupItemProps) {
  const style = use(ToggleGroupContext);
  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      className={cn(itemVariants({ size: style.size }), className)}
      // Base UI's mark for the item that takes the one tab stop.
      data-composite-item-active={style.chosen === props.value ? '' : undefined}
      {...props}
    >
      {label(children)}
    </TogglePrimitive>
  );
}

export { ToggleGroup, ToggleGroupItem };
