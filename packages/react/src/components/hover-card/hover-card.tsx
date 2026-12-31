'use client';

import { PreviewCard as PreviewCardPrimitive } from '@base-ui/react/preview-card';
import { createContext, use } from 'react';
import { cn } from '../../lib/utils.ts';

/** True when a handle joins several links to one card. */
const HoverCardContext = createContext(false);

/**
 * A preview of where a link goes. Pass `open` and `onOpenChange` to control it,
 * or a `handle` to share one card between several links.
 */
function HoverCard<Payload>(props: PreviewCardPrimitive.Root.Props<Payload>) {
  return (
    <HoverCardContext value={props.handle !== undefined}>
      <PreviewCardPrimitive.Root {...props} />
    </HoverCardContext>
  );
}

export interface HoverCardTriggerProps<Payload = unknown>
  extends Omit<PreviewCardPrimitive.Trigger.Props<Payload>, 'className'> {
  /**
   * How long the pointer rests on the link before the card shows, in milliseconds.
   * @default 500
   */
  delay?: number;
  className?: string;
}

/**
 * The link. It still goes where it points on a click or a tap. Give it your
 * router’s link or a `LinkButton` with `render`.
 */
function HoverCardTrigger<Payload>({ className, render, delay = 500, ...props }: HoverCardTriggerProps<Payload>) {
  return (
    <PreviewCardPrimitive.Trigger
      delay={delay}
      data-slot="hover-card-trigger"
      className={cn(
        !render &&
          'sn-focus rounded-sm font-medium underline decoration-input underline-offset-4 transition-[text-decoration-color] hover:decoration-foreground data-popup-open:decoration-foreground',
        className,
      )}
      render={render}
      {...props}
    />
  );
}

export interface HoverCardContentProps
  extends
    Omit<PreviewCardPrimitive.Popup.Props, 'className'>,
    Pick<PreviewCardPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> {
  /** Sizes and spaces the content, such as `w-80`. The surface follows it. */
  className?: string;
}

/** The card. It can be entered with the pointer, and holds nothing that is only there. */
function HoverCardContent({
  align = 'center',
  alignOffset,
  side = 'bottom',
  sideOffset = 8,
  className,
  children,
  ...props
}: HoverCardContentProps) {
  const travels = use(HoverCardContext);
  const body = (
    <div data-slot="hover-card-body" className={cn('w-72 max-w-(--available-width) p-4', className)}>
      {children}
    </div>
  );
  return (
    <PreviewCardPrimitive.Portal>
      <PreviewCardPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn('z-50', travels && 'snitt-hover-card-mover')}
      >
        <PreviewCardPrimitive.Popup
          data-slot="hover-card-content"
          className={cn('sn-popup snitt-peel p-0', travels && 'h-(--popup-height,auto) w-(--popup-width,auto)')}
          {...props}
        >
          {travels ? (
            <PreviewCardPrimitive.Viewport data-slot="hover-card-viewport" className="snitt-hover-card-viewport">
              {body}
            </PreviewCardPrimitive.Viewport>
          ) : (
            body
          )}
        </PreviewCardPrimitive.Popup>
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  );
}

const createHoverCardHandle = PreviewCardPrimitive.createHandle;

export { createHoverCardHandle, HoverCard, HoverCardContent, HoverCardTrigger };
