'use client';

import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';
import { useRender } from '@base-ui/react/use-render';
import { ChevronRightIcon } from 'lucide-react';
import {
  Children,
  createContext,
  isValidElement,
  use,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHotkey } from '../../hooks/use-hotkey.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { Drawer, DrawerContent, DrawerTitle } from '../drawer/drawer.tsx';
import { Glider } from '../glider/glider.tsx';
import { toAriaKeys, useAppleKeys } from '../kbd/kbd.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../tooltip/tooltip.tsx';

export type SidebarSide = 'inline-start' | 'inline-end';
export type SidebarCollapsible = 'icon' | 'offcanvas' | 'none';

const defaultLabels = { title: 'Sidebar', navigation: 'Main', toggle: 'Toggle sidebar' };

export interface SidebarState {
  /** The state of the column on a wide screen. */
  state: 'expanded' | 'collapsed';
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The drawer on a phone, which opens and closes on its own. */
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  /** Opens or closes whichever of the two is on screen. */
  toggleSidebar: () => void;
}

interface InternalState extends SidebarState {
  id: string;
  shortcut: string | null;
}

const SidebarContext = createContext<InternalState | null>(null);

function useSidebarState(): InternalState {
  const state = use(SidebarContext);
  if (!state) throw new Error('Sidebar parts have to be inside a SidebarProvider.');
  return state;
}

/** Read or change the sidebar from anywhere inside the provider. */
function useSidebar(): SidebarState {
  return useSidebarState();
}

/** True while the column around a part is folded down to its icons. */
const RailContext = createContext(false);

export interface SidebarProviderProps extends ComponentProps<'div'> {
  /**
   * Whether the column starts open. On the server, pass the value you read from
   * the cookie named by `cookieName`, so the page arrives in the right shape.
   * @default true
   */
  defaultOpen?: boolean;
  /** Controls the column. */
  open?: boolean;
  /** Called when someone opens or closes the column. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Remembers the choice in a cookie of this name. Read it on the server and
   * pass it to `defaultOpen`: `cookies().get('sidebar')?.value !== 'false'`.
   */
  cookieName?: string;
  /**
   * The keys that toggle it. `null` turns the shortcut off.
   * @default 'mod+b'
   */
  shortcut?: string | null;
  /**
   * Below this it is a drawer instead of a column.
   * @default '(max-width: 767px)'
   */
  mobileQuery?: string;
}

/** Holds the state and lays the sidebar beside the page. */
function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  cookieName,
  shortcut = 'mod+b',
  mobileQuery = '(max-width: 767px)',
  className,
  children,
  ...props
}: SidebarProviderProps) {
  const id = useId();
  const isMobile = useMediaQuery(mobileQuery);
  const [open, setOpenValue] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [openMobile, setOpenMobile] = useState(false);
  // Past the breakpoint the drawer is gone. It must not come back by itself on the way down.
  if (!isMobile && openMobile) setOpenMobile(false);
  // A shortcut is used many times a day, so it does not wait for an animation.
  const [instant, setInstant] = useState(false);

  const state = useMemo<InternalState>(() => {
    const setOpen = (next: boolean): void => {
      setInstant(false);
      setOpenValue(next);
      if (cookieName) document.cookie = `${cookieName}=${next}; path=/; max-age=31536000; samesite=lax`;
    };
    return {
      id,
      shortcut,
      state: open ? 'expanded' : 'collapsed',
      open,
      setOpen,
      openMobile,
      setOpenMobile,
      isMobile,
      toggleSidebar: () => (isMobile ? setOpenMobile(!openMobile) : setOpen(!open)),
    };
  }, [id, shortcut, open, openMobile, isMobile, cookieName, setOpenValue]);

  useHotkey(
    shortcut ?? 'mod+b',
    (event) => {
      // In rich text Control B is bold, and that wins.
      if (event.target instanceof HTMLElement && event.target.isContentEditable) return;
      event.preventDefault();
      state.toggleSidebar();
      setInstant(true);
    },
    { enabled: shortcut !== null, preventDefault: false },
  );

  return (
    <SidebarContext value={state}>
      <TooltipProvider delay={100}>
        <div
          data-slot="sidebar-wrapper"
          data-instant={instant || undefined}
          className={cn(
            'group/wrapper flex min-h-svh w-full bg-background [--sidebar-rail:calc(var(--spacing)*13)] [--sidebar-width:16rem]',
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext>
  );
}

export interface SidebarProps extends ComponentProps<'div'> {
  /**
   * Which edge it stands on. For `inline-end`, also put it after the inset.
   * @default 'inline-start'
   */
  side?: SidebarSide;
  /**
   * `icon` folds down to a rail of icons, `offcanvas` leaves entirely, `none`
   * always stays.
   * @default 'icon'
   */
  collapsible?: SidebarCollapsible;
}

/** The column. On a phone the same content opens as a drawer. */
function Sidebar({ side = 'inline-start', collapsible = 'icon', className, children, onClick, ref, ...props }: SidebarProps) {
  const labels = useLabels('sidebar', defaultLabels);
  const { id, state, isMobile, openMobile, setOpenMobile } = useSidebarState();
  const collapsed = state === 'collapsed' && collapsible !== 'none';
  const column = useRef<HTMLDivElement>(null);
  const both = useMemo(() => mergeRefs(column, ref), [ref]);
  const gone = collapsed && collapsible === 'offcanvas';

  // Folded away by the shortcut, it must not take focus to the top of the page with it.
  useLayoutEffect(() => {
    if (!gone || !column.current?.contains(document.activeElement)) return;
    column.current.closest('[data-slot="sidebar-wrapper"]')?.querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')?.focus();
  }, [gone]);

  if (isMobile) {
    const closeOnChoice = (event: MouseEvent<HTMLDivElement>): void => {
      onClick?.(event);
      // A new tab leaves this page where it is, so the drawer stays too.
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      const chosen = (event.target as Element).closest('a[href], [data-sidebar-choice]');
      // Something that opens a menu or a section has not taken anyone anywhere.
      if (chosen && !chosen.matches('[aria-haspopup], [aria-expanded]')) setOpenMobile(false);
    };
    return (
      <Drawer side={side} open={openMobile} onOpenChange={setOpenMobile}>
        <DrawerContent
          id={id}
          className="w-[min(18rem,calc(100%-3rem))] bg-sidebar text-sidebar-foreground [--sidebar-width:min(18rem,calc(100vw-3rem))]"
        >
          <DrawerTitle className="sr-only">{labels.title}</DrawerTitle>
          <div
            data-slot="sidebar"
            data-mobile=""
            className={cn('group/sidebar flex min-h-0 flex-1 flex-col', className)}
            onClick={closeOnChoice}
            ref={ref}
            {...props}
          >
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <div
      ref={both}
      id={id}
      data-slot="sidebar"
      data-side={side}
      data-state={collapsed ? 'collapsed' : 'expanded'}
      data-collapsible={collapsed ? collapsible : undefined}
      // Off screen it must not take focus.
      inert={collapsed && collapsible === 'offcanvas'}
      onClick={onClick}
      className={cn(
        'group/sidebar sticky top-0 flex h-(--sidebar-height,100svh) w-(--sidebar-width) shrink-0 justify-end overflow-clip text-sidebar-foreground max-md:hidden',
        // Opening is something large arriving; closing gets out of the way sooner.
        '[transition:width_var(--spring-settle)] in-data-instant:transition-none motion-reduce:transition-none',
        'data-[state=collapsed]:[transition:width_260ms_var(--ease-drawer)] in-data-instant:data-[state=collapsed]:transition-none motion-reduce:data-[state=collapsed]:transition-none',
        'data-[collapsible=icon]:w-(--sidebar-rail) data-[collapsible=offcanvas]:w-0',
        side === 'inline-end' && 'justify-start',
        className,
      )}
      {...props}
    >
      <div className={cn('flex h-full min-h-0 flex-col', collapsible === 'offcanvas' ? 'w-(--sidebar-width) shrink-0' : 'w-full')}>
        <RailContext value={collapsed && collapsible === 'icon'}>{children}</RailContext>
      </div>
    </div>
  );
}

export interface SidebarTriggerProps extends Omit<ComponentProps<'button'>, 'children'> {
  children?: ReactNode;
}

/** Opens and closes the sidebar. Keep it outside the sidebar, where it stays reachable. */
function SidebarTrigger({ className, onClick, children, ...props }: SidebarTriggerProps) {
  const labels = useLabels('sidebar', defaultLabels);
  const { id, shortcut, open, openMobile, isMobile, toggleSidebar } = useSidebarState();
  const apple = useAppleKeys();
  const expanded = isMobile ? openMobile : open;
  return (
    <button
      type="button"
      data-slot="sidebar-trigger"
      aria-label={labels.toggle}
      aria-expanded={expanded}
      // While the drawer is closed there is nothing to point at.
      aria-controls={!isMobile || openMobile ? id : undefined}
      aria-keyshortcuts={shortcut ? toAriaKeys(shortcut, apple) : undefined}
      className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggleSidebar();
      }}
      {...props}
    >
      {children ?? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          // The wall is drawn on the side the sidebar stands on.
          className="rtl:-scale-x-100 group-has-data-[side=inline-end]/wrapper:-scale-x-100 rtl:group-has-data-[side=inline-end]/wrapper:scale-x-100"
        >
          <rect x="3" y="4" width="18" height="16" rx="3" />
          {/* The wall of the picture moves the way the real one does. */}
          <path
            d="M9.5 4v16"
            className={cn(
              'transition-transform duration-300 ease-drawer motion-reduce:transition-none',
              !(isMobile ? openMobile : open) && '-translate-x-[2.5px]',
            )}
          />
        </svg>
      )}
    </button>
  );
}

export interface SidebarInsetProps extends ComponentProps<'main'> {
  /** Use another element when the page already has its `<main>`. */
  render?: ReactElement;
}

/** The page beside the sidebar: one block, cut from it by the page colour. */
function SidebarInset({ render, className, ref, ...props }: SidebarInsetProps) {
  return useRender({
    defaultTagName: 'main',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'sidebar-inset',
      className: cn(
        'relative flex min-w-0 flex-1 flex-col border border-transparent bg-card text-card-foreground',
        'md:m-2 md:ms-0 md:rounded-xl md:group-has-data-[side=inline-end]/wrapper:ms-2 md:group-has-data-[side=inline-end]/wrapper:me-0',
        className,
      ),
      ...props,
    },
  });
}

/** Stays at the top: the name of the app or a workspace switcher. */
function SidebarHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn('flex shrink-0 flex-col gap-0.5 p-2 in-data-mobile:pe-12', className)}
      {...props}
    />
  );
}

/**
 * The ink that marks the current page. It is one piece for everything in its
 * section, so it travels across groups and folded lists.
 */
function Ink() {
  return <Glider match="[data-ink]" invert className="rounded-loose" />;
}

/** The part that scrolls. It is the navigation landmark. */
function SidebarContent({ className, children, ...props }: ComponentProps<'nav'>) {
  const labels = useLabels('sidebar', defaultLabels);
  return (
    <nav
      data-slot="sidebar-content"
      aria-label={labels.navigation}
      className={cn('flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain', className)}
      {...props}
    >
      {/* As tall as the column, so opening a section does not resize what the ink is measured against. */}
      <div className="group/ink relative isolate flex min-h-full shrink-0 flex-col">
        {children}
        <Ink />
      </div>
    </nav>
  );
}

/** Stays at the bottom: the account, help, settings. */
function SidebarFooter({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <div data-slot="sidebar-footer" className={cn('shrink-0', className)} {...props}>
      <div className="group/ink relative isolate">
        <div className="flex flex-col gap-0.5 p-2">{children}</div>
        <Ink />
      </div>
    </div>
  );
}

/** Related entries under one label. */
function SidebarGroup({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="sidebar-group" className={cn('flex shrink-0 flex-col px-2 py-1', className)} {...props} />;
}

/** Names a group. On the rail it shrinks to a short mark, and nothing below moves. */
function SidebarGroupLabel({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-group-label"
      className={cn(
        'relative flex h-8 shrink-0 items-center px-2.5 text-xs font-medium text-muted-foreground in-data-ghost:text-current',
        'after:absolute after:inset-s-2.5 after:h-0.5 after:w-4 after:rounded-full after:bg-border after:opacity-0 after:transition-opacity after:duration-150',
        'group-data-[collapsible=icon]/sidebar:after:opacity-100 group-data-[collapsible=icon]/sidebar:after:delay-100',
        // Above the first group there is nothing to part it from.
        '[[data-slot=sidebar-group]:first-child>&]:after:hidden',
        className,
      )}
      {...props}
    >
      <span className="truncate transition-opacity delay-75 duration-200 group-data-[collapsible=icon]/sidebar:opacity-0 group-data-[collapsible=icon]/sidebar:delay-0 group-data-[collapsible=icon]/sidebar:duration-75">
        {children}
      </span>
    </div>
  );
}

/** The list of entries in a group. */
function SidebarMenu({ className, ...props }: ComponentProps<'ul'>) {
  return <ul data-slot="sidebar-menu" className={cn('flex flex-col gap-0.5', className)} {...props} />;
}

interface ItemState {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Whether the current page is inside this entry's list. */
  holdsCurrent: boolean;
  hold: () => () => void;
}

const ItemContext = createContext<ItemState | null>(null);

export interface SidebarMenuItemProps extends Omit<ComponentProps<'li'>, 'defaultValue'> {
  /** Controls the list under this entry, if it has one. */
  open?: boolean;
  /**
   * Whether that list starts open. Open the one that holds the current page.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when the list is folded open or shut. */
  onOpenChange?: (open: boolean) => void;
}

/** One entry, with whatever belongs to it: a badge, a list under it. */
function SidebarMenuItem({ open: openProp, defaultOpen = false, onOpenChange, className, ref, ...props }: SidebarMenuItemProps) {
  const rail = use(RailContext);
  const row = useRef<HTMLLIElement>(null);
  const both = useMemo(() => mergeRefs(row, ref), [ref]);

  // The rail folds the list away, so focus steps up to the entry that owns it.
  useLayoutEffect(() => {
    if (!rail || !row.current?.querySelector('[data-slot="sidebar-menu-sub"]')?.contains(document.activeElement)) return;
    row.current.querySelector<HTMLElement>(':scope > [data-slot="sidebar-menu-button"]')?.focus();
  }, [rail]);
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [held, setHeld] = useState(0);
  const [hold] = useState(() => () => {
    setHeld((count) => count + 1);
    return () => setHeld((count) => count - 1);
  });
  const state = useMemo(() => ({ open, setOpen, holdsCurrent: held > 0, hold }), [open, setOpen, held, hold]);
  return (
    <ItemContext value={state}>
      <CollapsiblePrimitive.Root
        // The rail has no room for a list, so it folds away and comes back.
        open={open && !rail}
        onOpenChange={setOpen}
        render={<li ref={both} data-slot="sidebar-menu-item" className={cn('relative [--sidebar-room:0px] has-[>span>[data-badge]]:[--sidebar-room:--spacing(8)]', className)} {...props} />}
      />
    </ItemContext>
  );
}

const buttonStyles = [
  'sn-press sn-focus group/button relative flex w-full min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-lg text-start text-sm font-medium select-none',
  'not-data-ink:hover:bg-accent data-ink:rounded-loose disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
  // Until the ink is there, and in forced colours, the entry draws its own.
  'not-group-data-gliding/ink:data-ink:bg-foreground not-group-data-gliding/ink:data-ink:text-background',
  'forced-colors:data-ink:sn-loose',
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
];

/**
 * The text keeps its width while the column narrows around it, so it never
 * wraps or grows dots on the way. It leaves first and comes back last.
 */
const labelStyles = [
  'min-w-0 shrink-0 truncate transition-opacity delay-75 duration-200',
  'group-data-[collapsible=icon]/sidebar:opacity-0 group-data-[collapsible=icon]/sidebar:delay-0 group-data-[collapsible=icon]/sidebar:duration-75',
];

/** Wraps bare text, and gathers it up to say it again in the tooltip. */
function readLabel(children: ReactNode): { content: ReactNode; text: string } {
  const words: string[] = [];
  const content = Children.map(children, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      const word = String(child).trim();
      if (!word) return null;
      words.push(word);
      return <span data-label="">{word}</span>;
    }
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === 'span') {
      if (typeof child.props.children === 'string') words.push(child.props.children);
    }
    return child;
  });
  return { content, text: words.join(' ') };
}

export interface SidebarMenuButtonProps extends ComponentProps<'button'> {
  /**
   * Marks the page you are on: the ink moves here and it gets `aria-current`.
   * @default false
   */
  isActive?: boolean;
  /**
   * What the rail says on hover and focus.
   * @default the text of the entry
   */
  tooltip?: ReactNode;
  /**
   * `lg` for two lines beside a picture, such as the account.
   * @default 'default'
   */
  size?: 'default' | 'lg';
  /** Your router's link, for example `render={<Link to="/orders" />}`. */
  render?: ReactElement;
}

/** An entry: an icon, a text, and where it goes. */
function SidebarMenuButton({
  isActive = false,
  tooltip,
  size = 'default',
  render,
  className,
  children,
  ref,
  ...props
}: SidebarMenuButtonProps) {
  const rail = use(RailContext);
  const item = use(ItemContext);
  const { content, text } = readLabel(children);
  // Folded away, the current page is marked on the entry it is folded into.
  const inked = isActive || Boolean(item?.holdsCurrent && (!item.open || rail) && 'aria-expanded' in props);
  const element = useRender({
    defaultTagName: 'button',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'sidebar-menu-button',
      'data-sidebar-choice': '',
      'data-ink': inked ? '' : undefined,
      'aria-current': isActive ? 'page' : undefined,
      type: render ? undefined : 'button',
      className: cn(
        buttonStyles,
        size === 'lg' ? 'h-12 ps-1 pe-2' : 'h-9 ps-2.5 pe-2',
        // A picture or an icon comes first and stays put; the text after it is what leaves.
        '[&>span:last-of-type]:w-[calc(var(--sidebar-width)-(--spacing(14.5)))] [&>span:last-of-type]:min-w-0 [&>span:last-of-type]:shrink-0 [&>span:last-of-type]:truncate [&>span:last-of-type]:transition-opacity [&>span:last-of-type]:delay-75 [&>span:last-of-type]:duration-200',
        'group-data-[collapsible=icon]/sidebar:[&>span:last-of-type]:opacity-0 group-data-[collapsible=icon]/sidebar:[&>span:last-of-type]:delay-0 group-data-[collapsible=icon]/sidebar:[&>span:last-of-type]:duration-75',
        size === 'lg' && '[&>span:last-of-type]:w-[calc(var(--sidebar-width)-(--spacing(17)))]',
        // Room for a badge, when the entry has one.
        '[&>span:last-of-type]:pe-(--sidebar-room)',
        className,
      ),
      children: content,
      ...props,
    },
  });
  return (
    <Tooltip disabled={!rail}>
      <TooltipTrigger render={element} />
      <TooltipContent side="inline-end" sideOffset={10}>
        {tooltip ?? text}
      </TooltipContent>
    </Tooltip>
  );
}

/** An entry that folds a list of its own open and shut. Put a `SidebarMenuSub` after it. */
function SidebarMenuSubTrigger({ children, ...props }: SidebarMenuButtonProps) {
  const rail = use(RailContext);
  const item = use(ItemContext);
  const { setOpen } = useSidebarState();
  return (
    <CollapsiblePrimitive.Trigger
      onClick={(event) => {
        if (!rail) return;
        // There is nowhere to show the list on the rail, so the column opens for it.
        event.preventBaseUIHandler();
        item?.setOpen(true);
        setOpen(true);
      }}
      render={
        <SidebarMenuButton {...props}>
          {children}
          <ChevronRightIcon
            aria-hidden="true"
            className="absolute inset-e-2 text-muted-foreground transition-[rotate,opacity] duration-200 in-data-ghost:text-current group-data-panel-open/button:rotate-90 group-data-[collapsible=icon]/sidebar:opacity-0 group-data-[collapsible=icon]/sidebar:duration-75 rtl:-scale-x-100 rtl:group-data-panel-open/button:-rotate-90 motion-reduce:transition-opacity"
          />
        </SidebarMenuButton>
      }
    />
  );
}

export interface SidebarMenuBadgeProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** A number rolls when it changes. On the rail the badge is a dot. */
  children?: ReactNode;
}

/** A count at the end of an entry. Put it after the button. */
function SidebarMenuBadge({ className, children, ...props }: SidebarMenuBadgeProps) {
  return (
    // A window as large as the entry. The number is placed for the full width, and while the column is narrower it must
    // be covered, not widen what the ink is measured against.
    <span className="pointer-events-none absolute inset-0 overflow-clip">
      <span
        data-slot="sidebar-menu-badge"
        data-badge=""
        className={cn(
          // Placed from the start, like the text: a narrowing column covers it instead of pushing it onto the icon.
          'pointer-events-none absolute inset-s-[calc(var(--sidebar-width)-(--spacing(6.5)))] top-2.5 z-2 flex h-4 min-w-4 -translate-x-full items-center justify-center rounded-full text-xs font-medium tabular-nums text-muted-foreground rtl:translate-x-full',
          // The ink lies over the entry and its copy of the number, so this one gets out of its way.
          // Coming back, it waits until the ink has moved off it.
          'transition-opacity delay-100 duration-150 [li:has(>[data-ink])>span>&]:transition-none',
          '[li:has(>[data-ink])>span>&]:opacity-0 in-data-ghost:[li:has(>[data-ink])>span>&]:text-current in-data-ghost:[li:has(>[data-ink])>span>&]:opacity-100',
          'group-data-[collapsible=icon]/sidebar:inset-s-6 group-data-[collapsible=icon]/sidebar:top-1.5 group-data-[collapsible=icon]/sidebar:size-2 group-data-[collapsible=icon]/sidebar:min-w-0 group-data-[collapsible=icon]/sidebar:translate-x-0 group-data-[collapsible=icon]/sidebar:overflow-hidden group-data-[collapsible=icon]/sidebar:bg-primary group-data-[collapsible=icon]/sidebar:text-transparent group-data-[collapsible=icon]/sidebar:opacity-100!',
          'forced-colors:opacity-100! forced-colors:group-data-[collapsible=icon]/sidebar:bg-[CanvasText] forced-colors:[li:has(>[data-ink])>span>&]:forced-color-adjust-none forced-colors:[li:has(>[data-ink])>span>&]:text-[HighlightText]',
          className,
        )}
        {...props}
      >
        {typeof children === 'number' ? <NumberTicker value={children} /> : children}
      </span>
    </span>
  );
}

/** A list under an entry. It folds with the entry's `SidebarMenuSubTrigger`. */
function SidebarMenuSub({ className, ...props }: ComponentProps<'ul'>) {
  return (
    <CollapsiblePrimitive.Panel
      keepMounted
      className="h-(--collapsible-panel-height) overflow-clip [overflow-clip-margin:4px] transition-[height,opacity] duration-250 ease-drawer data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-opacity"
    >
      <ul data-slot="sidebar-menu-sub" className={cn('flex flex-col gap-0.5 pt-0.5', className)} {...props} />
    </CollapsiblePrimitive.Panel>
  );
}

/** One line of a `SidebarMenuSub`. */
function SidebarMenuSubItem({ className, ...props }: ComponentProps<'li'>) {
  return <li data-slot="sidebar-menu-sub-item" className={cn('relative', className)} {...props} />;
}

export interface SidebarMenuSubButtonProps extends ComponentProps<'a'> {
  /**
   * Marks the page you are on.
   * @default false
   */
  isActive?: boolean;
  /** Your router's link. */
  render?: ReactElement;
}

/** A link inside a `SidebarMenuSub`, lined up with the text above it. */
function SidebarMenuSubButton({ isActive = false, render, className, children, ref, ...props }: SidebarMenuSubButtonProps) {
  const rail = use(RailContext);
  const item = use(ItemContext);
  const hold = item?.hold;

  useLayoutEffect(() => (isActive ? hold?.() : undefined), [isActive, hold]);

  return useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'sidebar-menu-sub-button',
      'data-sidebar-choice': '',
      'data-ink': isActive && item?.open && !rail ? '' : undefined,
      'aria-current': isActive ? 'page' : undefined,
      className: cn(buttonStyles, 'h-8 ps-8.5 pe-2 font-normal no-underline data-ink:font-medium pointer-coarse:h-11', className),
      children: <span className={cn(labelStyles, 'flex-1 shrink')}>{children}</span>,
      ...props,
    },
  });
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarMenuSubTrigger,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
};
