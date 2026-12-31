'use client';

import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { CheckIcon, ChevronRightIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';
import { formatKeys, toAriaKeys, useAppleKeys } from '../kbd/kbd.tsx';

export type MenuItemVariant = 'default' | 'destructive';

const itemStyles =
  "sn-option [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-highlighted:[&_svg:not([class*='text-'])]:text-accent-foreground";

/** Holds the open state. Pass `open` and `onOpenChange` to control it yourself. */
function DropdownMenu<Payload>(props: MenuPrimitive.Root.Props<Payload>) {
  return <MenuPrimitive.Root {...props} />;
}

export interface DropdownMenuTriggerProps extends Omit<MenuPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens the menu. Give it your own button with `render`. */
function DropdownMenuTrigger({ className, ...props }: DropdownMenuTriggerProps) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" className={className} {...props} />;
}

export interface DropdownMenuContentProps
  extends
    Omit<MenuPrimitive.Popup.Props, 'className'>,
    Pick<MenuPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'anchor' | 'side' | 'sideOffset'> {
  className?: string;
}

/** The list of actions. It flips and shifts to stay on screen. */
function DropdownMenuContent({
  align = 'start',
  alignOffset,
  anchor,
  side = 'bottom',
  sideOffset = 6,
  className,
  children,
  ...props
}: DropdownMenuContentProps) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={8}
        className="z-50 outline-none" // lint-ok: outline - the positioner is never focused, its popup is
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn('sn-popup sn-unfold relative isolate min-w-48', className)}
          {...props}
        >
          {children}
          <Glider
            match="[data-highlighted]"
            pace="quick"
            // The corners of a row.
            className="rounded-[calc(var(--radius)*1.4-var(--spacing))] bg-accent data-[variant=destructive]:bg-destructive"
          />
        </MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export interface DropdownMenuItemProps extends Omit<MenuPrimitive.Item.Props, 'className'> {
  /**
   * `destructive` for actions that delete or cannot be undone.
   * @default 'default'
   */
  variant?: MenuItemVariant;
  /**
   * Shows the shortcut at the end of the row, such as `mod+d`. Wire the keys up
   * yourself with `useHotkey`: the menu is not there to listen while it is closed.
   */
  shortcut?: string;
  className?: string;
}

/** One action. Closes the menu when it runs. */
function DropdownMenuItem({ variant = 'default', shortcut, className, children, ...props }: DropdownMenuItemProps) {
  const apple = useAppleKeys();
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-variant={variant}
      aria-keyshortcuts={shortcut ? toAriaKeys(shortcut, apple) : undefined}
      className={cn(
        itemStyles,
        'data-[variant=destructive]:text-destructive-ink data-[variant=destructive]:data-highlighted:text-destructive-foreground data-[variant=destructive]:[&_*]:text-current!',
        className,
      )}
      {...props}
    >
      {children}
      {shortcut ? (
        // Hidden because `aria-keyshortcuts` already says it.
        <DropdownMenuShortcut aria-hidden="true">{formatKeys(shortcut, apple).join(apple ? '' : '+')}</DropdownMenuShortcut>
      ) : null}
    </MenuPrimitive.Item>
  );
}

export interface DropdownMenuLinkItemProps extends Omit<MenuPrimitive.LinkItem.Props, 'className'> {
  className?: string;
}

/** A row that goes somewhere. Give it your router’s link with `render`. */
function DropdownMenuLinkItem({ className, ...props }: DropdownMenuLinkItemProps) {
  return (
    <MenuPrimitive.LinkItem data-slot="dropdown-menu-link-item" className={cn(itemStyles, className)} {...props} />
  );
}

/** Extra text at the end of a row, such as a shortcut or a count. */
function DropdownMenuShortcut({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn('ms-auto ps-6 text-xs tabular-nums text-muted-foreground', className)}
      {...props}
    />
  );
}

export interface DropdownMenuCheckboxItemProps extends Omit<MenuPrimitive.CheckboxItem.Props, 'className'> {
  className?: string;
}

/** A setting that turns on and off. The menu stays open. */
function DropdownMenuCheckboxItem({ className, children, ...props }: DropdownMenuCheckboxItemProps) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      className={cn(itemStyles, 'ps-8', className)}
      {...props}
    >
      <MenuPrimitive.CheckboxItemIndicator className="absolute inset-s-2.5">
        <CheckIcon aria-hidden="true" />
      </MenuPrimitive.CheckboxItemIndicator>
      {children}
    </MenuPrimitive.CheckboxItem>
  );
}

/** Rows where exactly one is chosen. */
function DropdownMenuRadioGroup(props: MenuPrimitive.RadioGroup.Props) {
  return <MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}

export interface DropdownMenuRadioItemProps extends Omit<MenuPrimitive.RadioItem.Props, 'className'> {
  className?: string;
}

/** One choice in a `DropdownMenuRadioGroup`. */
function DropdownMenuRadioItem({ className, children, ...props }: DropdownMenuRadioItemProps) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={cn(itemStyles, 'ps-8', className)}
      {...props}
    >
      <MenuPrimitive.RadioItemIndicator className="absolute inset-s-2.5">
        <CheckIcon aria-hidden="true" />
      </MenuPrimitive.RadioItemIndicator>
      {children}
    </MenuPrimitive.RadioItem>
  );
}

/** Groups rows under a label. */
function DropdownMenuGroup(props: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

export interface DropdownMenuLabelProps extends Omit<MenuPrimitive.GroupLabel.Props, 'className'> {
  className?: string;
}

/** Names a `DropdownMenuGroup`. It has to be inside one. */
function DropdownMenuLabel({ className, ...props }: DropdownMenuLabelProps) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      className={cn('px-2.5 pt-2 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  );
}

export interface DropdownMenuSeparatorProps extends Omit<MenuPrimitive.Separator.Props, 'className'> {
  className?: string;
}

/** Cuts the menu in two between unrelated actions. */
function DropdownMenuSeparator({ className, ...props }: DropdownMenuSeparatorProps) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn('sn-slice -mx-1 my-1', className)}
      {...props}
    />
  );
}

/** Holds a menu inside the menu. */
function DropdownMenuSub(props: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot {...props} />;
}

export interface DropdownMenuSubTriggerProps extends Omit<MenuPrimitive.SubmenuTrigger.Props, 'className'> {
  className?: string;
}

/** The row that opens a submenu. */
function DropdownMenuSubTrigger({ className, children, ...props }: DropdownMenuSubTriggerProps) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      className={cn(itemStyles, 'data-popup-open:bg-accent', className)}
      {...props}
    >
      {children}
      <ChevronRightIcon aria-hidden="true" className="ms-auto rtl:-scale-x-100" />
    </MenuPrimitive.SubmenuTrigger>
  );
}

/** The submenu’s rows. */
function DropdownMenuSubContent({ side = 'inline-end', sideOffset = 2, alignOffset = -5, ...props }: DropdownMenuContentProps) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      side={side}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
