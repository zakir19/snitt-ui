'use client';

import { ContextMenu as ContextMenuPrimitive } from '@base-ui/react/context-menu';
import { createContext, use, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { cn } from '../../lib/utils.ts';
import {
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
} from '../dropdown-menu/dropdown-menu.tsx';

/**
 * How the menu was asked for. Base UI marks every opening by `contextmenu` as
 * instant, but only a menu from the keyboard should be there at once.
 */
const ContextMenuContext = createContext({ byKeyboard: false, setByKeyboard: (_byKeyboard: boolean): void => {} });

/** Holds the open state. Pass `open` and `onOpenChange` to control it yourself. */
function ContextMenu(props: ContextMenuPrimitive.Root.Props) {
  const [byKeyboard, setByKeyboard] = useState(false);
  return (
    <ContextMenuContext value={{ byKeyboard, setByKeyboard }}>
      <ContextMenuPrimitive.Root {...props} />
    </ContextMenuContext>
  );
}

export interface ContextMenuTriggerProps extends Omit<ContextMenuPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens the menu at an element, as if the right button had been pressed in its middle. */
function openFromKeyboard(event: KeyboardEvent<HTMLDivElement>): boolean {
  if (!(event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) return false;
  event.preventDefault();
  const focused = event.target instanceof HTMLElement ? event.target : event.currentTarget;
  const box = focused.getBoundingClientRect();
  focused.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: Math.round(getComputedStyle(focused).direction === 'rtl' ? box.right - 16 : box.left + 16),
      clientY: Math.round(box.top + box.height / 2),
    }),
  );
  return true;
}

/**
 * The area that answers a right click or a long press. It takes focus, so that
 * Shift with F10 and the menu key work too. On touch it gives under the finger
 * until the menu opens. While its menu is open it comes loose, so you can see
 * what the actions are about.
 */
function ContextMenuTrigger({ className, onKeyDown, onPointerDown, ...props }: ContextMenuTriggerProps) {
  const { setByKeyboard } = use(ContextMenuContext);
  return (
    <ContextMenuPrimitive.Trigger
      data-slot="context-menu-trigger"
      tabIndex={0}
      // A plain element may not have a name, so a named area is a group.
      role={props['aria-label'] || props['aria-labelledby'] ? 'group' : undefined}
      className={cn(
        'sn-focus select-none [transition:border-radius_var(--spring-loose),scale_var(--spring-pop),background-color_120ms]',
        'data-popup-open:rounded-loose',
        'pointer-coarse:active:scale-[0.97] pointer-coarse:active:[transition:scale_500ms_ease-out] pointer-coarse:data-popup-open:scale-100 motion-reduce:scale-100! motion-reduce:[transition:background-color_120ms]',
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented && openFromKeyboard(event)) setByKeyboard(true);
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        setByKeyboard(false);
      }}
      {...props}
    />
  );
}

export interface ContextMenuContentProps extends ComponentProps<typeof DropdownMenuContent> {}

/** The list of actions. It breaks out at the pointer and unfolds from there. */
function ContextMenuContent({ side = 'bottom', sideOffset = 2, className, onFocus, ...props }: ContextMenuContentProps) {
  const { byKeyboard } = use(ContextMenuContext);
  return (
    <DropdownMenuContent
      data-slot="context-menu-content"
      side={side}
      sideOffset={sideOffset}
      // From the keyboard the menu itself gets focus. The first row is what people expect.
      // Focus coming back from a row, as when the pointer leaves it, stays put.
      onFocus={(event) => {
        onFocus?.(event);
        const menu = event.currentTarget;
        if (!byKeyboard || event.target !== menu || menu.contains(event.relatedTarget)) return;
        queueMicrotask(() => menu.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')?.focus());
      }}
      // The unfold starts as a small square at the pointer instead of as wide as a button.
      className={cn(
        '[--anchor-width:2.25rem]',
        !byKeyboard &&
          'data-open:data-[instant=click]:[transition:clip-path_var(--spring-pop),translate_var(--spring-pop),opacity_60ms_linear]',
        className,
      )}
      {...props}
    />
  );
}

export interface ContextMenuItemProps extends Omit<ComponentProps<typeof DropdownMenuItem>, 'variant' | 'shortcut'> {
  /**
   * `destructive` for actions that delete or cannot be undone.
   * @default 'default'
   */
  variant?: 'default' | 'destructive';
  /** Shows the shortcut at the end of the row, such as `mod+d`. Wire it up with `useHotkey`. */
  shortcut?: string;
}

/** One action. Closes the menu when it runs. */
function ContextMenuItem(props: ContextMenuItemProps) {
  return <DropdownMenuItem data-slot="context-menu-item" {...props} />;
}

/** A row that goes somewhere. Give it your router’s link with `render`. */
function ContextMenuLinkItem(props: ComponentProps<typeof DropdownMenuLinkItem>) {
  return <DropdownMenuLinkItem data-slot="context-menu-link-item" {...props} />;
}

/** Extra text at the end of a row. */
function ContextMenuShortcut(props: ComponentProps<'span'>) {
  return <DropdownMenuShortcut data-slot="context-menu-shortcut" {...props} />;
}

/** A setting that turns on and off. The menu stays open. */
function ContextMenuCheckboxItem(props: ComponentProps<typeof DropdownMenuCheckboxItem>) {
  return <DropdownMenuCheckboxItem data-slot="context-menu-checkbox-item" {...props} />;
}

/** Rows where exactly one is chosen. */
function ContextMenuRadioGroup(props: ComponentProps<typeof DropdownMenuRadioGroup>) {
  return <DropdownMenuRadioGroup data-slot="context-menu-radio-group" {...props} />;
}

/** One choice in a `ContextMenuRadioGroup`. */
function ContextMenuRadioItem(props: ComponentProps<typeof DropdownMenuRadioItem>) {
  return <DropdownMenuRadioItem data-slot="context-menu-radio-item" {...props} />;
}

/** Groups rows under a label. */
function ContextMenuGroup(props: ComponentProps<typeof DropdownMenuGroup>) {
  return <DropdownMenuGroup data-slot="context-menu-group" {...props} />;
}

/** Names a `ContextMenuGroup`. It has to be inside one. */
function ContextMenuLabel(props: ComponentProps<typeof DropdownMenuLabel>) {
  return <DropdownMenuLabel data-slot="context-menu-label" {...props} />;
}

/** Cuts the menu in two between unrelated actions. */
function ContextMenuSeparator(props: ComponentProps<typeof DropdownMenuSeparator>) {
  return <DropdownMenuSeparator data-slot="context-menu-separator" {...props} />;
}

/** Holds a menu inside the menu. */
function ContextMenuSub(props: ComponentProps<typeof DropdownMenuSub>) {
  return <DropdownMenuSub {...props} />;
}

/** The row that opens a submenu. */
function ContextMenuSubTrigger(props: ComponentProps<typeof DropdownMenuSubTrigger>) {
  return <DropdownMenuSubTrigger data-slot="context-menu-sub-trigger" {...props} />;
}

/** The submenu’s rows. */
function ContextMenuSubContent(props: ComponentProps<typeof DropdownMenuSubContent>) {
  return <DropdownMenuSubContent data-slot="context-menu-sub-content" {...props} />;
}

export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuLinkItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
};
