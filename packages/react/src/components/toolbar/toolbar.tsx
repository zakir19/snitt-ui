'use client';

import { Toolbar as ToolbarPrimitive } from '@base-ui/react/toolbar';
import { useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';

/** What the hover plate can rest on. Toggle group options are tools too. */
const TOOLS = '[data-toolbar-item], [data-slot="toggle-group-item"]';

const toolStyles = [
  'sn-press sn-focus sn-target relative inline-flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent px-2 text-sm font-medium whitespace-nowrap select-none',
  'not-in-data-gliding:hover:bg-accent data-popup-open:bg-accent',
  'aria-pressed:sn-loose aria-pressed:bg-primary aria-pressed:text-primary-foreground forced-colors:aria-pressed:text-[HighlightText]',
  'data-disabled:cursor-not-allowed data-disabled:opacity-50',
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
];

export interface ToolbarProps extends Omit<ToolbarPrimitive.Root.Props, 'className'> {
  className?: string;
}

/**
 * A strip of tools that takes one tab stop. A single plate follows the pointer
 * from tool to tool. Name it with `aria-label`.
 */
function Toolbar({ orientation = 'horizontal', className, children, onPointerOver, onPointerLeave, onPointerDown, onPointerUp, onPointerCancel, ref, ...props }: ToolbarProps) {
  const root = useRef<HTMLDivElement | null>(null);
  const refs = useMemo(() => mergeRefs(root, ref), [ref]);

  const mark = (next: Element | null): void => {
    const current = root.current?.querySelector('[data-hover]');
    if (current === next) return;
    current?.removeAttribute('data-hover');
    next?.setAttribute('data-hover', '');
  };

  const follow = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const target = event.target as Element;
    // Menus opened from a tool are portalled, but their events still arrive here.
    if (event.pointerType === 'touch' || !event.currentTarget.contains(target)) return;
    const tool = target.closest(TOOLS);
    // The gap between two tools keeps the plate where it is, so it never blinks.
    if (tool) mark(tool.matches('[data-disabled], [aria-disabled="true"]') ? null : tool);
  };

  return (
    <ToolbarPrimitive.Root
      ref={refs}
      data-slot="toolbar"
      orientation={orientation}
      className={cn(
        // It never wraps: a wrapped bar leaves cuts hanging at the ends of its lines.
        // Too narrow, it scrolls sideways, and the arrow keys bring each tool into view.
        'relative isolate flex w-fit max-w-full items-center gap-0.5 overflow-x-auto overscroll-x-contain rounded-xl bg-card p-1 text-card-foreground [scrollbar-width:none] pointer-coarse:py-1.5 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:overflow-x-visible',
        // Inside a toolbar a toggle group is not a block of its own: its options are tools.
        '**:data-[slot=toggle-group]:isolation-auto **:data-[slot=toggle-group]:shrink-0 **:data-[slot=toggle-group-item]:h-8 **:data-[slot=toggle-group-item]:min-w-8 **:data-[slot=toggle-group-item]:rounded-md [&_[data-slot=toggle-group-item]:not([data-pressed])]:text-card-foreground [&_[data-slot=toggle-group-item]:not([data-pressed])]:before:bg-transparent',
        className,
      )}
      onPointerOver={(event) => {
        follow(event);
        onPointerOver?.(event);
      }}
      onPointerLeave={(event) => {
        mark(null);
        // A press that wanders off ends somewhere the bar never hears of.
        event.currentTarget.removeAttribute('data-down');
        onPointerLeave?.(event);
      }}
      onPointerDown={(event) => {
        event.currentTarget.toggleAttribute('data-down', true);
        onPointerDown?.(event);
      }}
      onPointerUp={(event) => {
        event.currentTarget.removeAttribute('data-down');
        onPointerUp?.(event);
      }}
      onPointerCancel={(event) => {
        event.currentTarget.removeAttribute('data-down');
        onPointerCancel?.(event);
      }}
      {...props}
    >
      {children}
      <Glider
        match="[data-hover]"
        pace="quick"
        // Below the options' own fills, so a tool that is on keeps its colour.
        className="-z-10 rounded-md bg-accent transition-[opacity,scale] in-data-down:scale-90 motion-reduce:scale-100 forced-colors:border forced-colors:border-[Highlight]"
      />
    </ToolbarPrimitive.Root>
  );
}

export interface ToolbarGroupProps extends Omit<ToolbarPrimitive.Group.Props, 'className'> {
  className?: string;
}

/** Tools that belong together. */
function ToolbarGroup({ className, ...props }: ToolbarGroupProps) {
  return (
    <ToolbarPrimitive.Group
      data-slot="toolbar-group"
      className={cn('flex shrink-0 items-center gap-0.5 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch', className)}
      {...props}
    />
  );
}

export interface ToolbarButtonProps extends Omit<ToolbarPrimitive.Button.Props, 'className'> {
  className?: string;
}

/** One tool. Give `render` a `Toggle` or a menu trigger to make it one. Icon-only tools need `aria-label`. */
function ToolbarButton({ className, ...props }: ToolbarButtonProps) {
  return (
    <ToolbarPrimitive.Button data-slot="toolbar-button" data-toolbar-item="" className={cn(toolStyles, className)} {...props} />
  );
}

export interface ToolbarLinkProps extends Omit<ToolbarPrimitive.Link.Props, 'className'> {
  className?: string;
}

/** A tool that goes somewhere, or a quiet status that links to its history. */
function ToolbarLink({ className, ...props }: ToolbarLinkProps) {
  return (
    <ToolbarPrimitive.Link
      data-slot="toolbar-link"
      data-toolbar-item=""
      className={cn(toolStyles, 'font-normal text-muted-foreground no-underline hover:text-foreground', className)}
      {...props}
    />
  );
}

export interface ToolbarInputProps extends Omit<ToolbarPrimitive.Input.Props, 'className'> {
  className?: string;
}

/** A small field in the bar. Use one, and put it last: the arrow keys also move its caret. */
function ToolbarInput({ className, ...props }: ToolbarInputProps) {
  return (
    <ToolbarPrimitive.Input
      data-slot="toolbar-input"
      className={cn(
        'sn-well h-8 w-36 min-w-24 shrink-0 rounded-md px-2.5 text-sm placeholder:text-muted-foreground pointer-coarse:h-11 pointer-coarse:text-base',
        className,
      )}
      {...props}
    />
  );
}

export interface ToolbarSeparatorProps extends Omit<ToolbarPrimitive.Separator.Props, 'className'> {
  className?: string;
}

/** Cuts the bar in two. */
function ToolbarSeparator({ className, ...props }: ToolbarSeparatorProps) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="toolbar-separator"
      className={cn(
        'shrink-0 self-stretch bg-background forced-colors:bg-[CanvasText]',
        'data-[orientation=vertical]:mx-1 data-[orientation=vertical]:-my-1 data-[orientation=vertical]:w-[max(1px,var(--cut,2px))]',
        'data-[orientation=horizontal]:-mx-1 data-[orientation=horizontal]:my-1 data-[orientation=horizontal]:h-[max(1px,var(--cut,2px))]',
        className,
      )}
      {...props}
    />
  );
}

export { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator };
