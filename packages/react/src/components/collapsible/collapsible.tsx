'use client';

import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';
import { cn } from '../../lib/utils.ts';

export interface CollapsibleProps extends Omit<CollapsiblePrimitive.Root.Props, 'className'> {
  className?: string;
}

/** Holds whether it is open. Pass `open` and `onOpenChange` to control it yourself. */
function Collapsible({ className, ...props }: CollapsibleProps) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" className={cn('min-w-0', className)} {...props} />;
}

export interface CollapsibleTriggerProps extends Omit<CollapsiblePrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens and closes. It has no look of its own: give it your button with `render`. */
function CollapsibleTrigger({ className, ...props }: CollapsibleTriggerProps) {
  return <CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" className={className} {...props} />;
}

export interface CollapsibleContentProps extends Omit<CollapsiblePrimitive.Panel.Props, 'className'> {
  /**
   * Lets the browser’s own page search look inside while it is closed and open
   * it on a match.
   * @default true
   */
  hiddenUntilFound?: boolean;
  /** Classes for the box around your content, inside the part that changes height. */
  className?: string;
}

/** What comes out from under the trigger. */
function CollapsibleContent({ hiddenUntilFound = true, className, children, ...props }: CollapsibleContentProps) {
  return (
    <CollapsiblePrimitive.Panel
      data-slot="collapsible-content"
      hiddenUntilFound={hiddenUntilFound}
      // A few pixels of room at the sides, so focus rings at the edge are not clipped.
      className={cn(
        'group/collapsible -mx-1 h-(--collapsible-panel-height) overflow-clip data-open:[overflow-clip-margin:4px] [transition:height_var(--spring-settle)] motion-reduce:transition-none',
        'data-starting-style:h-0 data-ending-style:h-0 data-ending-style:[transition:height_200ms_var(--ease-snap)]',
      )}
      {...props}
    >
      {/*
       * The content moves up by its own height while the box shrinks by the same,
       * so it slides under the edge. The wrapper stays put: Base UI reads the
       * panel's scroll height, and content moved out of the box does not count.
       */}
      <div className="flow-root px-1">
        <div
          className={cn(
            'flow-root [transition:translate_var(--spring-settle),opacity_200ms_ease]',
            'group-data-starting-style/collapsible:-translate-y-full group-data-starting-style/collapsible:opacity-0',
            'group-data-ending-style/collapsible:-translate-y-full group-data-ending-style/collapsible:opacity-0 group-data-ending-style/collapsible:[transition:translate_200ms_var(--ease-snap),opacity_160ms_ease]',
            'motion-reduce:translate-none!',
            className,
          )}
        >
          {children}
        </div>
      </div>
    </CollapsiblePrimitive.Panel>
  );
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
