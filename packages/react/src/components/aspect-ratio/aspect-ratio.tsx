import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';

export interface AspectRatioProps extends ComponentProps<'div'> {
  /**
   * Width divided by height, for example `16 / 9`.
   * @default 1
   */
  ratio?: number;
}

/** A box that keeps its shape at any width. When the ratio changes, it reshapes. */
function AspectRatio({ ratio = 1, className, style, ...props }: AspectRatioProps) {
  return (
    <div
      data-slot="aspect-ratio"
      className={cn(
        'relative w-full min-w-0 motion-safe:[transition:aspect-ratio_var(--spring-settle)] [&>*]:absolute [&>*]:inset-0 [&>*]:size-full [&>img]:object-cover [&>video]:object-cover',
        className,
      )}
      style={{ aspectRatio: ratio, ...style }}
      {...props}
    />
  );
}

export { AspectRatio };
