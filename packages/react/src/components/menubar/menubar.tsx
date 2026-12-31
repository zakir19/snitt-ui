'use client';

import { Menubar as MenubarPrimitive } from '@base-ui/react/menubar';
import { createContext, use, useEffect, useId, useRef, useState, type ComponentProps, type RefObject } from 'react';
import { cn } from '../../lib/utils.ts';
import {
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
  type DropdownMenuCheckboxItemProps,
  type DropdownMenuContentProps,
  type DropdownMenuItemProps,
  type DropdownMenuLabelProps,
  type DropdownMenuLinkItemProps,
  type DropdownMenuRadioItemProps,
  type DropdownMenuSeparatorProps,
  type DropdownMenuSubTriggerProps,
  type DropdownMenuTriggerProps,
} from '../dropdown-menu/dropdown-menu.tsx';
import { Glider } from '../glider/glider.tsx';

interface Bar {
  /** Which menu of the bar is open, so that going to the next one is not an entrance. */
  open: string | null;
  /** Whether the last thing the person used was a key. */
  keyboard: boolean;
}

const BarContext = createContext<RefObject<Bar>>({ current: { open: null, keyboard: false } });
const SwitchContext = createContext(false);

export interface MenubarProps extends Omit<MenubarPrimitive.Props, 'className'> {
  className?: string;
}

/**
 * The row of menus at the top of an application. The ink runs to whichever menu
 * is open. Name it with `aria-label`.
 */
function Menubar({ className, children, onKeyDownCapture, onPointerMoveCapture, ...props }: MenubarProps) {
  const bar = useRef<Bar>({ open: null, keyboard: false });
  return (
    <BarContext value={bar}>
      <MenubarPrimitive
        data-slot="menubar"
        // Menus are portalled, but their events still pass through here.
        onKeyDownCapture={(event) => {
          bar.current.keyboard = true;
          onKeyDownCapture?.(event);
        }}
        onPointerMoveCapture={(event) => {
          bar.current.keyboard = false;
          onPointerMoveCapture?.(event);
        }}
        className={cn(
          'relative isolate flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-xl bg-card p-1 text-card-foreground',
          className,
        )}
        {...props}
      >
        {children}
        {/* It lies on top and turns each word it crosses, so none is ever dark on dark. */}
        <Glider match="[data-popup-open]" pace="quick" invert className="rounded-loose" />
      </MenubarPrimitive>
    </BarContext>
  );
}

/** One menu of the bar. Takes the same props as `DropdownMenu`. */
function MenubarMenu({ onOpenChange, ...props }: ComponentProps<typeof DropdownMenu>) {
  const bar = use(BarContext);
  const id = useId();
  const [switched, setSwitched] = useState(false);
  // Closed from outside there is no `onOpenChange`, and the bar would go on believing this menu is open.
  useEffect(() => {
    if (props.open === false && bar.current.open === id) bar.current.open = null;
  }, [props.open, bar, id]);
  return (
    <SwitchContext value={switched}>
      <DropdownMenu
        onOpenChange={(open, details) => {
          onOpenChange?.(open, details);
          if (details.isCanceled) return;
          if (open) {
            setSwitched(bar.current.open !== null && bar.current.open !== id);
            bar.current.open = id;
          } else {
            const replaced = details.reason === 'sibling-open' || details.reason === 'list-navigation';
            setSwitched(replaced);
            if (bar.current.open === id) bar.current.open = null;
          }
        }}
        {...props}
      />
    </SwitchContext>
  );
}

export interface MenubarTriggerProps extends DropdownMenuTriggerProps {}

/** The word in the bar that opens a menu. */
function MenubarTrigger({ className, ...props }: MenubarTriggerProps) {
  return (
    <DropdownMenuTrigger
      data-slot="menubar-trigger"
      className={cn(
        'sn-press sn-focus sn-target relative inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent px-3 text-sm font-medium select-none',
        // Before the ink exists, on the server, an open menu draws its own.
        'not-data-disabled:hover:bg-accent data-popup-open:sn-loose not-in-data-gliding:data-popup-open:bg-foreground not-in-data-gliding:data-popup-open:text-background',
        'data-disabled:cursor-not-allowed data-disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export interface MenubarContentProps extends DropdownMenuContentProps {}

/** The open menu. It unfolds the first time and changes at once after that. */
function MenubarContent({ className, sideOffset = 8, alignOffset = -4, onFocus, ...props }: MenubarContentProps) {
  const switched = use(SwitchContext);
  const bar = use(BarContext);
  return (
    <DropdownMenuContent
      data-slot="menubar-content"
      // Arrowing to the next menu lands on the menu itself. The first row is what people expect.
      onFocus={(event) => {
        onFocus?.(event);
        const menu = event.currentTarget;
        if (event.target !== menu || !switched || !bar.current.keyboard) return;
        queueMicrotask(() => menu.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')?.focus());
      }}
      data-switch={switched || undefined}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      className={cn(
        'data-switch:transition-none! data-switch:data-starting-style:translate-none data-switch:data-starting-style:opacity-100 data-switch:data-starting-style:[clip-path:none]',
        className,
      )}
      {...props}
    />
  );
}

export interface MenubarItemProps extends DropdownMenuItemProps {}

/** One command. */
function MenubarItem(props: MenubarItemProps) {
  return <DropdownMenuItem data-slot="menubar-item" {...props} />;
}

export interface MenubarLinkItemProps extends DropdownMenuLinkItemProps {}

/** A row that goes somewhere. */
function MenubarLinkItem(props: MenubarLinkItemProps) {
  return <DropdownMenuLinkItem data-slot="menubar-link-item" {...props} />;
}

export interface MenubarCheckboxItemProps extends DropdownMenuCheckboxItemProps {}

/** A setting that turns on and off. */
function MenubarCheckboxItem(props: MenubarCheckboxItemProps) {
  return <DropdownMenuCheckboxItem data-slot="menubar-checkbox-item" {...props} />;
}

/** Rows where exactly one is chosen. */
function MenubarRadioGroup(props: ComponentProps<typeof DropdownMenuRadioGroup>) {
  return <DropdownMenuRadioGroup data-slot="menubar-radio-group" {...props} />;
}

export interface MenubarRadioItemProps extends DropdownMenuRadioItemProps {}

/** One choice in a `MenubarRadioGroup`. */
function MenubarRadioItem(props: MenubarRadioItemProps) {
  return <DropdownMenuRadioItem data-slot="menubar-radio-item" {...props} />;
}

/** Groups rows under a label. */
function MenubarGroup(props: ComponentProps<typeof DropdownMenuGroup>) {
  return <DropdownMenuGroup data-slot="menubar-group" {...props} />;
}

export interface MenubarLabelProps extends DropdownMenuLabelProps {}

/** Names a `MenubarGroup`. */
function MenubarLabel(props: MenubarLabelProps) {
  return <DropdownMenuLabel data-slot="menubar-label" {...props} />;
}

export interface MenubarSeparatorProps extends DropdownMenuSeparatorProps {}

/** Cuts the menu between unrelated commands. */
function MenubarSeparator(props: MenubarSeparatorProps) {
  return <DropdownMenuSeparator data-slot="menubar-separator" {...props} />;
}

/** Extra text at the end of a row. */
function MenubarShortcut(props: ComponentProps<typeof DropdownMenuShortcut>) {
  return <DropdownMenuShortcut data-slot="menubar-shortcut" {...props} />;
}

/** Holds a menu inside a menu. */
function MenubarSub(props: ComponentProps<typeof DropdownMenuSub>) {
  return <DropdownMenuSub {...props} />;
}

export interface MenubarSubTriggerProps extends DropdownMenuSubTriggerProps {}

/** The row that opens a submenu. */
function MenubarSubTrigger(props: MenubarSubTriggerProps) {
  return <DropdownMenuSubTrigger data-slot="menubar-sub-trigger" {...props} />;
}

export interface MenubarSubContentProps extends DropdownMenuContentProps {}

/** The submenu’s rows. */
function MenubarSubContent(props: MenubarSubContentProps) {
  return <DropdownMenuSubContent data-slot="menubar-sub-content" {...props} />;
}

export {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarLinkItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
};
