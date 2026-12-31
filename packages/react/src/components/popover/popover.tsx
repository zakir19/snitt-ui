'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { createContext, use, useMemo, useState, type ComponentProps } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

interface PopoverState {
  /** True when a handle joins several triggers to one popover. */
  travels: boolean;
  anchor: HTMLElement | null;
  setAnchor: (anchor: HTMLElement | null) => void;
}

const PopoverContext = createContext<PopoverState>({ travels: false, anchor: null, setAnchor: () => {} });

/**
 * Holds the open state. Pass `open` and `onOpenChange` to control it yourself.
 * Pass a `handle` to share one popover between several triggers.
 */
function Popover<Payload>(props: PopoverPrimitive.Root.Props<Payload>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const travels = props.handle !== undefined;
  const state = useMemo(() => ({ travels, anchor, setAnchor }), [travels, anchor]);
  return (
    <PopoverContext value={state}>
      <PopoverPrimitive.Root {...props} />
    </PopoverContext>
  );
}

export interface PopoverTriggerProps<Payload = unknown>
  extends Omit<PopoverPrimitive.Trigger.Props<Payload>, 'className'> {
  className?: string;
}

/** Opens the popover. Give it your own button with `render`. */
function PopoverTrigger<Payload>({ className, ...props }: PopoverTriggerProps<Payload>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" className={className} {...props} />;
}

/** Makes the popover open next to this instead of next to its trigger. */
function PopoverAnchor({ ref, ...props }: ComponentProps<'div'>) {
  const { setAnchor } = use(PopoverContext);
  const both = useMemo(() => mergeRefs(setAnchor, ref), [setAnchor, ref]);
  return <div data-slot="popover-anchor" {...props} ref={both} />;
}

export interface PopoverContentProps
  extends
    Omit<PopoverPrimitive.Popup.Props, 'className'>,
    Pick<PopoverPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'anchor' | 'side' | 'sideOffset'> {
  /** Sizes and spaces the content, such as `w-80` or `p-2`. The surface follows it. */
  className?: string;
}

/** The floating surface. It flips and shifts to stay on screen. */
function PopoverContent({
  align = 'center',
  alignOffset,
  anchor,
  side = 'bottom',
  sideOffset = 8,
  className,
  children,
  ...props
}: PopoverContentProps) {
  const context = use(PopoverContext);
  const body = (
    <div data-slot="popover-body" className={cn('w-72 max-w-(--available-width) p-4', className)}>
      {children}
    </div>
  );
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        data-slot="popover-positioner"
        align={align}
        alignOffset={alignOffset}
        anchor={anchor ?? context.anchor ?? undefined}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn('z-50 outline-none', context.travels && 'snitt-popover-mover')} // lint-ok: outline - the positioner is never focused, its popup is
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            'sn-popup sn-unfold p-0',
            context.travels && 'snitt-popover-travel h-(--popup-height,auto) w-(--popup-width,auto)',
          )}
          {...props}
        >
          {/* A popover opened from inside a `Field` still belongs to it as far as React knows.
              Without a field of their own, the controls in here would take its label and name. */}
          <FieldPrimitive.Root className="contents">
            {context.travels ? (
              <PopoverPrimitive.Viewport data-slot="popover-viewport" className="snitt-popover-viewport">
                {body}
              </PopoverPrimitive.Viewport>
            ) : (
              body
            )}
          </FieldPrimitive.Root>
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

/** Title and description together. */
function PopoverHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="popover-header" className={cn('mb-3 grid gap-1', className)} {...props} />;
}

export interface PopoverTitleProps extends Omit<PopoverPrimitive.Title.Props, 'className'> {
  className?: string;
}

/** Names the popover. */
function PopoverTitle({ className, ...props }: PopoverTitleProps) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={cn('text-sm leading-5 font-semibold wrap-anywhere', className)}
      {...props}
    />
  );
}

export interface PopoverDescriptionProps extends Omit<PopoverPrimitive.Description.Props, 'className'> {
  className?: string;
}

/** A sentence under the title. */
function PopoverDescription({ className, ...props }: PopoverDescriptionProps) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      className={cn('text-sm leading-5 text-pretty text-muted-foreground wrap-anywhere', className)}
      {...props}
    />
  );
}

export interface PopoverCloseProps extends Omit<PopoverPrimitive.Close.Props, 'className'> {
  className?: string;
}

/** Closes the popover. Give it your own button with `render`. */
function PopoverClose({ className, ...props }: PopoverCloseProps) {
  return <PopoverPrimitive.Close data-slot="popover-close" className={className} {...props} />;
}

const createPopoverHandle = PopoverPrimitive.createHandle;

export {
  createPopoverHandle,
  Popover,
  PopoverAnchor,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};
