'use client';

import { NavigationMenu as NavigationMenuPrimitive } from '@base-ui/react/navigation-menu';
import { cva } from 'class-variance-authority';
import { createContext, use, useRef } from 'react';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { Glider } from '../glider/glider.tsx';

/** A link inside a panel looks like a card. One in the bar looks like its neighbours. */
const PanelContext = createContext(false);

const navigationMenuTriggerStyle = cva([
  'sn-press sn-focus sn-target group/trigger relative inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-transparent px-3 text-sm font-medium whitespace-nowrap text-foreground no-underline select-none',
  'not-in-data-gliding:data-popup-open:bg-block hover:bg-accent data-popup-open:hover:bg-transparent not-in-data-gliding:data-popup-open:hover:bg-block',
  'data-active:sn-loose data-active:bg-foreground data-active:text-background data-active:hover:bg-foreground',
]);

export interface NavigationMenuProps extends Omit<NavigationMenuPrimitive.Root.Props, 'className'> {
  /**
   * Which edge of the section name the panel lines up with.
   * @default 'start'
   */
  align?: NavigationMenuPrimitive.Positioner.Props['align'];
  /**
   * Space between the bar and the panel.
   * @default 8
   */
  sideOffset?: number;
  className?: string;
}

/**
 * The links of a site, with panels for the larger sections. One panel changes
 * shape from section to section, and what is in it slides the way you went.
 */
function NavigationMenu({ align = 'start', sideOffset = 8, delay = 80, closeDelay = 150, className, children, ...props }: NavigationMenuProps) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      delay={delay}
      closeDelay={closeDelay}
      className={cn('relative max-w-full', className)}
      {...props}
    >
      {children}
      <NavigationMenuPrimitive.Portal>
        <NavigationMenuPrimitive.Positioner
          data-slot="navigation-menu-positioner"
          align={align}
          sideOffset={sideOffset}
          collisionPadding={8}
          collisionAvoidance={{ side: 'none' }}
          className={cn(
            'z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width)',
            '[transition:top_var(--spring-settle),left_var(--spring-settle),right_var(--spring-settle)] data-instant:transition-none motion-reduce:transition-none',
            // Carries the pointer over the gap between the bar and the panel.
            'before:absolute before:inset-x-0 before:-top-2 before:h-2',
          )}
        >
          <NavigationMenuPrimitive.Popup
            data-slot="navigation-menu-popup"
            className={cn(
              'sn-unfold relative h-(--popup-height) w-(--popup-width) max-w-(--available-width) overflow-hidden rounded-xl border border-transparent bg-popover text-sm text-popover-foreground shadow-lg',
              '[transition:clip-path_var(--spring-pop),translate_var(--spring-pop),opacity_80ms_linear,width_var(--spring-settle),height_var(--spring-settle)]',
              'motion-reduce:[transition:opacity_120ms_ease]',
            )}
          >
            <NavigationMenuPrimitive.Viewport data-slot="navigation-menu-viewport" className="relative size-full overflow-hidden" />
          </NavigationMenuPrimitive.Popup>
        </NavigationMenuPrimitive.Positioner>
      </NavigationMenuPrimitive.Portal>
    </NavigationMenuPrimitive.Root>
  );
}

export interface NavigationMenuListProps extends Omit<NavigationMenuPrimitive.List.Props, 'className'> {
  className?: string;
}

/** The row of sections. A plate slides to the one that is open. */
function NavigationMenuList({ className, children, ...props }: NavigationMenuListProps) {
  return (
    // The plate lies beside the list, since a list may only hold list items.
    <div className="relative isolate">
      <NavigationMenuPrimitive.List
        data-slot="navigation-menu-list"
        className={cn('m-0 flex list-none flex-wrap items-center gap-0.5 p-0', className)}
        {...props}
      >
        {children}
      </NavigationMenuPrimitive.List>
      <Glider match="[data-popup-open]" className="rounded-lg bg-block" />
    </div>
  );
}

export interface NavigationMenuItemProps extends Omit<NavigationMenuPrimitive.Item.Props, 'className'> {
  className?: string;
}

/** One section or link of the bar. */
function NavigationMenuItem({ className, ...props }: NavigationMenuItemProps) {
  return <NavigationMenuPrimitive.Item data-slot="navigation-menu-item" className={className} {...props} />;
}

export interface NavigationMenuTriggerProps extends Omit<NavigationMenuPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** The section name that opens its panel, by pointer or keys. */
function NavigationMenuTrigger({ className, children, onPointerEnter, onClick, onKeyDown, ...props }: NavigationMenuTriggerProps) {
  const enteredAt = useRef(Number.NEGATIVE_INFINITY);
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(navigationMenuTriggerStyle(), className)}
      onPointerEnter={(event) => {
        // Only a mouse hovers. A finger enters with every tap, and its second tap means close.
        enteredAt.current = event.pointerType === 'mouse' ? event.timeStamp : Number.NEGATIVE_INFINITY;
        onPointerEnter?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        // Moving from one open section to the next switches on hover. A click that
        // follows means "this one", so it must not close what just opened.
        const justArrived = event.detail > 0 && event.timeStamp - enteredAt.current < 500;
        if (justArrived && event.currentTarget.getAttribute('aria-expanded') === 'true') event.preventBaseUIHandler();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== 'ArrowDown') return;
        const trigger = event.currentTarget;
        // Base UI opens the panel; the arrow also means "take me into it".
        requestAnimationFrame(() => {
          const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
          panel?.querySelector<HTMLElement>('[data-slot=navigation-menu-content]:not([data-ending-style]) :is(a[href], button)')?.focus();
        });
      }}
      {...props}
    >
      {children}
      <NavigationMenuPrimitive.Icon
        data-slot="navigation-menu-icon"
        render={(iconProps, state) => (
          <span {...iconProps}>
            <AnimatedIcon name="chevron" active={state.open} className="size-3.5 text-muted-foreground" />
          </span>
        )}
      />
    </NavigationMenuPrimitive.Trigger>
  );
}

export interface NavigationMenuContentProps extends Omit<NavigationMenuPrimitive.Content.Props, 'className'> {
  className?: string;
}

/** The panel of one section. Give it a width. */
function NavigationMenuContent({ className, ...props }: NavigationMenuContentProps) {
  return (
    <PanelContext value>
      <NavigationMenuPrimitive.Content
        data-slot="navigation-menu-content"
        className={cn(
          'box-border h-full max-h-(--available-height) w-max max-w-[calc(100vw-1rem)] overflow-y-auto p-2',
          '[transition:opacity_220ms_ease,translate_var(--spring-move)]',
          // Changing section, the new words wait for the old ones to clear, so the two never print over each other.
          'data-activation-direction:[transition:opacity_180ms_ease_70ms,translate_var(--spring-move)]',
          'data-starting-style:opacity-0 data-starting-style:data-[activation-direction=left]:-translate-x-6 data-starting-style:data-[activation-direction=right]:translate-x-6',
          // The old section is gone before the new one has settled.
          'data-ending-style:opacity-0 data-ending-style:[transition:opacity_90ms_ease,translate_160ms_var(--ease-snap)] data-ending-style:data-[activation-direction=left]:translate-x-6 data-ending-style:data-[activation-direction=right]:-translate-x-6',
          'motion-reduce:translate-none! motion-reduce:[transition:opacity_120ms_ease]',
          className,
        )}
        {...props}
      />
    </PanelContext>
  );
}

export interface NavigationMenuLinkProps extends Omit<NavigationMenuPrimitive.Link.Props, 'className'> {
  className?: string;
}

/**
 * A link, in the bar or in a panel. Set `active` on the page you are on. Choosing
 * one closes the panel. Give your router’s link to `render`.
 */
function NavigationMenuLink({ closeOnClick = true, className, ...props }: NavigationMenuLinkProps) {
  const inPanel = use(PanelContext);
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      closeOnClick={closeOnClick}
      className={cn(
        inPanel
          ? 'sn-press sn-focus-inset flex flex-col gap-0.5 rounded-lg border border-transparent p-3 text-sm text-popover-foreground no-underline hover:bg-accent data-active:sn-loose data-active:bg-foreground data-active:text-background data-active:hover:bg-foreground data-active:**:text-background'
          : navigationMenuTriggerStyle(),
        className,
      )}
      {...props}
    />
  );
}

export { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle };
