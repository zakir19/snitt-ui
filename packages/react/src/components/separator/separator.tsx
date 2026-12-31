import { Separator as SeparatorPrimitive } from '@base-ui/react/separator';
import { Children } from 'react';
import { cn } from '../../lib/utils.ts';

export interface SeparatorProps extends Omit<SeparatorPrimitive.Props, 'className'> {
  /**
   * A line that is only there to look at is hidden from screen readers. Set it
   * to `false` when it marks where one group ends and the next begins.
   * @default true
   */
  decorative?: boolean;
  /**
   * The line draws itself from the middle when it appears. For a divider that
   * turns up while someone is looking, such as above new messages.
   * @default false
   */
  draw?: boolean;
  className?: string;
}

/** A line between two things, with an optional word in the middle. */
function Separator({ orientation = 'horizontal', decorative = true, draw = false, className, children, ...props }: SeparatorProps) {
  const vertical = orientation === 'vertical';
  const labelled = children !== undefined && children !== null && children !== false;
  // `{count} new` arrives as two pieces. Both belong to the name.
  const words = Children.toArray(children);
  const name = words.every((word) => typeof word === 'string' || typeof word === 'number') ? words.join('') : '';
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      role={decorative ? 'none' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      // What is inside a separator is not read, so its words become its name.
      aria-label={!decorative && name ? name : undefined}
      className={cn(
        'shrink-0',
        vertical ? 'self-stretch' : 'w-full',
        !labelled && [
          'border-border',
          vertical ? 'border-s' : 'border-t',
          draw && '[transition:scale_var(--spring-settle)]',
          draw && (vertical ? 'motion-safe:starting:scale-y-0' : 'motion-safe:starting:scale-x-0'),
        ],
        labelled && [
          'flex items-center gap-3 text-xs font-medium text-muted-foreground before:flex-1 before:border-border after:flex-1 after:border-border',
          vertical ? 'flex-col before:border-s after:border-s' : 'before:border-t after:border-t',
          // Each half grows outwards from the word.
          draw && 'before:[transition:scale_var(--spring-settle)] after:[transition:scale_var(--spring-settle)]',
          draw && !vertical && 'motion-safe:starting:before:scale-x-0 motion-safe:starting:after:scale-x-0 ltr:before:origin-right ltr:after:origin-left rtl:before:origin-left rtl:after:origin-right', // lint-ok: logical - the origin is set per direction
          draw && vertical && 'before:origin-bottom after:origin-top motion-safe:starting:before:scale-y-0 motion-safe:starting:after:scale-y-0',
        ],
        className,
      )}
      {...props}
    >
      {children}
    </SeparatorPrimitive>
  );
}

export { Separator };
