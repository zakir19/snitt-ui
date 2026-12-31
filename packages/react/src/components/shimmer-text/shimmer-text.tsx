import type { ComponentProps, CSSProperties } from 'react';
import { cn } from '../../lib/utils.ts';

export interface ShimmerTextProps extends ComponentProps<'span'> {
  /**
   * Whether the work it names is still going on. When it is not, the text is
   * plain text.
   * @default true
   */
  active?: boolean;
  /**
   * How often the light passes, from one to three. It then rests, so nothing
   * moves for ever.
   * @default 3
   */
  times?: 1 | 2 | 3;
}

/**
 * A short status such as “Thinking”, in quiet ink, that a full strength copy of
 * itself passes over. Both inks are readable.
 */
function ShimmerText({ active = true, times = 3, className, style, children, ...props }: ShimmerTextProps) {
  return (
    <span
      data-slot="shimmer-text"
      data-active={active || undefined}
      className={cn('relative inline-block max-w-full', active && 'text-muted-foreground', className)}
      style={{ '--snitt-shimmer-times': times, ...style } as CSSProperties}
      {...props}
    >
      {children}
      {active ? (
        <span
          // A new step gets its own passes.
          key={typeof children === 'string' ? children : undefined}
          aria-hidden="true"
          data-slot="shimmer-text-light"
          className="pointer-events-none absolute inset-0 snitt-shimmer text-foreground select-none motion-reduce:hidden forced-colors:hidden"
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}

export { ShimmerText };
