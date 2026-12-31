'use client';

import { ScrollArea as ScrollAreaPrimitive } from '@base-ui/react/scroll-area';
import type { ComponentProps, Ref } from 'react';
import { cn } from '../../lib/utils.ts';

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

export interface ScrollAreaProps extends Omit<ScrollAreaPrimitive.Root.Props, 'className'> {
  /**
   * Which way the content can run.
   * @default 'vertical'
   */
  orientation?: ScrollAreaOrientation;
  /**
   * Fades the sides that have more to show.
   * @default true
   */
  fade?: boolean;
  /**
   * Passed to the element that scrolls, for `onScroll` or an `id`. It becomes a
   * named region when you give it `aria-label` or `aria-labelledby`.
   */
  viewportProps?: Omit<ComponentProps<'div'>, 'ref' | 'children'>;
  /** The element that scrolls. */
  viewportRef?: Ref<HTMLDivElement>;
  className?: string;
}

/** A box that scrolls natively, with thin bars that show up while you need them. */
function ScrollArea({ orientation = 'vertical', fade = true, viewportProps, viewportRef, className, children, ...props }: ScrollAreaProps) {
  const named = viewportProps?.['aria-label'] ?? viewportProps?.['aria-labelledby'];
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn('relative flex min-h-0 flex-col overflow-hidden', className)} {...props}>
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        role={named ? 'region' : undefined}
        {...viewportProps}
        ref={viewportRef}
        className={cn(
          'sn-focus-inset min-h-0 flex-1 overscroll-contain rounded-[inherit]',
          fade && 'snitt-scroll-fade',
          viewportProps?.className,
        )}
      >
        <ScrollAreaPrimitive.Content
          data-slot="scroll-area-content"
          // Without this a vertical list would grow sideways with its longest line.
          style={orientation === 'vertical' ? { minWidth: '100%', width: '100%' } : undefined}
        >
          {children}
        </ScrollAreaPrimitive.Content>
      </ScrollAreaPrimitive.Viewport>
      {orientation !== 'horizontal' ? <ScrollBar /> : null}
      {orientation !== 'vertical' ? <ScrollBar orientation="horizontal" /> : null}
      {orientation === 'both' ? <ScrollAreaPrimitive.Corner /> : null}
    </ScrollAreaPrimitive.Root>
  );
}

export interface ScrollBarProps extends Omit<ScrollAreaPrimitive.Scrollbar.Props, 'className'> {
  className?: string;
}

/** One bar. `ScrollArea` already has the ones it needs. */
function ScrollBar({ orientation = 'vertical', className, ...props }: ScrollBarProps) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-bar"
      orientation={orientation}
      className={cn(
        'group/bar z-10 flex touch-none justify-center p-0.5 opacity-0 transition-opacity delay-600 duration-400 select-none',
        'data-hovering:opacity-100 data-hovering:delay-0 data-hovering:duration-100 data-scrolling:opacity-100 data-scrolling:delay-0 data-scrolling:duration-100',
        'data-[orientation=horizontal]:h-3 data-[orientation=horizontal]:flex-col data-[orientation=vertical]:w-3',
        className,
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-thumb"
        className={cn(
          // Thin at rest. Pointing at the bar fills it out, ready to be grabbed.
          'rounded-full bg-input [transition:clip-path_var(--spring-press),background-color_120ms] motion-reduce:transition-[background-color]',
          'group-data-[orientation=vertical]/bar:w-full group-data-[orientation=vertical]/bar:[clip-path:inset(0_2px_round_99px)]',
          'group-data-[orientation=horizontal]/bar:h-full group-data-[orientation=horizontal]/bar:[clip-path:inset(2px_0_round_99px)]',
          'group-hover/bar:bg-muted-foreground group-hover/bar:[clip-path:inset(0_0_round_99px)]! active:bg-muted-foreground active:[clip-path:inset(0_0_round_99px)]!',
          'forced-colors:bg-[CanvasText]',
        )}
      />
    </ScrollAreaPrimitive.Scrollbar>
  );
}

export { ScrollArea, ScrollBar };
