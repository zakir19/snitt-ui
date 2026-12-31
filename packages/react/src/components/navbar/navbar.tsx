'use client';

import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';
import { useRender } from '@base-ui/react/use-render';
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { isComposing } from '../../lib/keys.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { buttonVariants } from '../button/button.tsx';
import { Glider } from '../glider/glider.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { navigation: 'Main', menu: 'Menu' };

interface NavbarState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const NavbarContext = createContext<NavbarState>({ open: false, setOpen: () => {} });

/** Whether an item sits in the bar or in the phone menu. */
const PlaceContext = createContext<'bar' | 'menu'>('bar');

/** The box that scrolls the bar's page, or `null` for the window. */
function scrollerOf(element: Element): HTMLElement | null {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    if (node !== document.documentElement && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

export interface NavbarProps extends ComponentProps<'header'> {
  /**
   * Slides the bar away while scrolling down. It comes back on the way up, and
   * when anything in it takes focus.
   * @default false
   */
  hideOnScroll?: boolean;
  /** Controls the phone menu. */
  menuOpen?: boolean;
  /**
   * Whether the phone menu starts open.
   * @default false
   */
  defaultMenuOpen?: boolean;
  /** Called when the phone menu opens or closes. */
  onMenuOpenChange?: (open: boolean) => void;
}

/**
 * The bar at the top of a site. It lies flat on the page until you scroll, then
 * comes loose from it.
 */
function Navbar({
  hideOnScroll = false,
  menuOpen,
  defaultMenuOpen = false,
  onMenuOpenChange,
  className,
  children,
  onFocus,
  onBlur,
  onKeyDown,
  ref,
  ...props
}: NavbarProps) {
  const bar = useRef<HTMLElement>(null);
  const both = useMemo(() => mergeRefs(bar, ref), [ref]);
  const [open, setOpen] = useControllableState({ value: menuOpen, defaultValue: defaultMenuOpen, onChange: onMenuOpenChange });
  const [scrolled, setScrolled] = useState(false);
  const [away, setAway] = useState(false);
  const state = useMemo(() => ({ open, setOpen }), [open, setOpen]);

  useEffect(() => {
    const header = bar.current;
    if (!header) return;
    const scroller = scrollerOf(header);
    const target: HTMLElement | Window = scroller ?? window;
    const offset = (): number => (scroller ? scroller.scrollTop : window.scrollY);
    // Where the last turn of direction happened, so a shaky finger changes nothing.
    let anchor = offset();
    const read = (): void => {
      const top = Math.max(0, offset());
      setScrolled(top > 4);
      if (top <= header.offsetHeight) {
        setAway(false);
        anchor = top;
      } else if (Math.abs(top - anchor) > 6) {
        setAway(top > anchor);
        anchor = top;
      }
    };
    read();
    target.addEventListener('scroll', read, { passive: true });

    // Whatever takes focus or is jumped to must land below the bar, not under it.
    const root = scroller ?? document.documentElement;
    const before = root.style.scrollPaddingTop;
    const pad = (): void => {
      root.style.scrollPaddingTop = `${header.offsetHeight}px`;
    };
    pad();
    const size = new ResizeObserver(pad);
    size.observe(header);
    return () => {
      target.removeEventListener('scroll', read);
      size.disconnect();
      root.style.scrollPaddingTop = before;
    };
  }, []);

  // A press anywhere else puts the menu away.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent): void => {
      const target = event.target as Element;
      // A select or a dialog opened from the menu is drawn elsewhere on the page, but it is still part of it.
      const portal = target.closest?.('[data-base-ui-portal]');
      if (portal && !portal.contains(bar.current)) return;
      if (!bar.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, setOpen]);

  const hidden = hideOnScroll && away && !open;
  const loose = scrolled || open;

  return (
    <NavbarContext value={state}>
      <CollapsiblePrimitive.Root
        open={open}
        onOpenChange={setOpen}
        render={
          <header
            ref={both}
            data-slot="navbar"
            data-scrolled={scrolled || undefined}
            data-hidden={hidden || undefined}
            className={cn(
              'sticky top-0 isolate z-40 w-full text-foreground',
              // Coming back is something large arriving; leaving gets out of the way.
              'transition-[translate,background-color] duration-[420ms,80ms] ease-drawer motion-reduce:transition-[background-color]',
              'data-hidden:-translate-y-full data-hidden:duration-[200ms,80ms]',
              loose && 'bg-background',
              className,
            )}
            onFocus={(event) => {
              onFocus?.(event);
              setAway(false);
            }}
            onBlur={(event) => {
              onBlur?.(event);
              // Tabbing on past the menu must not leave it lying over what has focus.
              const next = event.relatedTarget;
              if (open && next && !event.currentTarget.contains(next) && !next.closest('[data-base-ui-portal]')) setOpen(false);
            }}
            onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
              onKeyDown?.(event);
              if (event.key !== 'Escape' || !open || isComposing(event)) return;
              event.stopPropagation();
              setOpen(false);
              bar.current?.querySelector<HTMLElement>('[data-slot="navbar-menu-toggle"]')?.focus();
            }}
            {...props}
          />
        }
      >
        {/* Only this plate moves. What is written on it stays exactly where it was. */}
        <span
          aria-hidden="true"
          data-slot="navbar-plate"
          className={cn(
            'pointer-events-none absolute inset-0 -z-1 transition-[clip-path,background-color] duration-[340ms,80ms] ease-drawer motion-reduce:transition-[background-color]',
            loose
              ? 'bg-card [clip-path:inset(6px_8px_round_calc(var(--radius)*1.4))] forced-colors:inset-x-2 forced-colors:inset-y-1.5 forced-colors:rounded-xl forced-colors:border forced-colors:border-[CanvasText] forced-colors:[clip-path:none]'
              : 'bg-transparent [clip-path:inset(0_0_round_0px)]',
          )}
        />
        <div data-slot="navbar-row" className="flex h-16 items-center gap-3 px-5">
          {children}
        </div>
      </CollapsiblePrimitive.Root>
    </NavbarContext>
  );
}

export interface NavbarBrandProps extends ComponentProps<'a'> {
  /** Your router's link. */
  render?: ReactElement;
}

/** The name of the site. It links home. */
function NavbarBrand({ render, className, ref, ...props }: NavbarBrandProps) {
  return useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'navbar-brand',
      className: cn(
        'sn-focus flex min-w-0 shrink items-center gap-2 rounded-md text-base font-semibold tracking-tight whitespace-nowrap no-underline me-auto md:me-2 [&_svg]:size-5 [&_svg]:shrink-0',
        className,
      ),
      ...props,
    },
  });
}

/** The links of a wide screen. The ink slides to the page you are on. */
function NavbarContent({ className, children, ...props }: ComponentProps<'nav'>) {
  const labels = useLabels('navbar', defaultLabels);
  return (
    <nav data-slot="navbar-content" aria-label={labels.navigation} className={cn('min-w-0 max-md:hidden', className)} {...props}>
      <div role="list" className="group/ink relative isolate flex w-fit gap-0.5">
        {children}
        <Glider match="[data-ink]" invert />
      </div>
    </nav>
  );
}

export interface NavbarItemProps extends ComponentProps<'a'> {
  /**
   * Marks the page you are on: the ink moves here and it gets `aria-current`.
   * @default false
   */
  isActive?: boolean;
  /** Your router's link, for example `render={<Link to="/orders" />}`. */
  render?: ReactElement;
}

/** One link, in the bar or in the phone menu. */
function NavbarItem({ isActive = false, render, className, ref, onClick, ...props }: NavbarItemProps) {
  const place = use(PlaceContext);
  const { setOpen } = use(NavbarContext);
  const link = useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'navbar-item',
      'data-ink': isActive ? '' : undefined,
      'aria-current': isActive ? 'page' : undefined,
      className: cn(
        'sn-press sn-focus sn-target relative flex items-center rounded-lg text-sm font-medium whitespace-nowrap no-underline not-data-ink:hover:bg-accent data-ink:rounded-loose forced-colors:data-ink:sn-loose',
        place === 'bar'
          ? 'h-9 px-3 not-group-data-gliding/ink:data-ink:bg-foreground not-group-data-gliding/ink:data-ink:text-background'
          : 'h-11 px-3.5 data-ink:bg-foreground data-ink:text-background',
        className,
      ),
      onClick: (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (place !== 'menu' || event.metaKey || event.ctrlKey || event.shiftKey) return;
        // The link is about to leave with the menu, and focus must not leave with it.
        const item = event.currentTarget;
        if (item.contains(document.activeElement)) {
          item.closest('[data-slot="navbar"]')?.querySelector<HTMLElement>('[data-slot="navbar-menu-toggle"]')?.focus({ preventScroll: true });
        }
        setOpen(false);
      },
      ...props,
    },
  });
  return place === 'bar' ? <div role="listitem">{link}</div> : <li>{link}</li>;
}

/** What you can do, at the far end of the bar. */
function NavbarActions({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="navbar-actions" className={cn('flex shrink-0 items-center gap-2 md:ms-auto', className)} {...props} />;
}

export interface NavbarMenuToggleProps extends Omit<CollapsiblePrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens the phone menu. It only shows on a narrow screen. */
function NavbarMenuToggle({ className, ...props }: NavbarMenuToggleProps) {
  const labels = useLabels('navbar', defaultLabels);
  const { open } = use(NavbarContext);
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="navbar-menu-toggle"
      aria-label={labels.menu}
      className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'md:hidden', className)}
      {...props}
    >
      <AnimatedIcon name="menu" active={open} className="size-5!" />
    </CollapsiblePrimitive.Trigger>
  );
}

export interface NavbarMenuProps extends ComponentProps<'nav'> {}

/** The links of a phone: a second block that unfolds from under the bar. */
function NavbarMenu({ className, children, ...props }: NavbarMenuProps) {
  const labels = useLabels('navbar', defaultLabels);
  const wide = useMediaQuery('(min-width: 768px)');
  const { open, setOpen } = use(NavbarContext);
  // A menu that is no longer on screen is not open.
  useEffect(() => {
    if (wide && open) setOpen(false);
  }, [wide, open, setOpen]);
  if (wide) return null;
  return (
    <PlaceContext value="menu">
      <CollapsiblePrimitive.Panel
        render={
          <nav
            data-slot="navbar-menu"
            aria-label={labels.navigation}
            className={cn(
              'group/menu absolute inset-x-2 top-[calc(100%-4px)] max-h-[calc(100svh-5rem)] overflow-y-auto overscroll-contain rounded-xl border border-transparent bg-popover p-1.5 text-popover-foreground shadow-lg md:hidden',
              // Only the window opens. The links stand still behind it.
              '[clip-path:inset(-2rem_round_calc(var(--radius)*1.4+2rem))] transition-[clip-path,opacity] duration-[340ms,80ms] ease-drawer',
              'data-starting-style:opacity-0 data-starting-style:[clip-path:inset(0_0_100%_0_round_calc(var(--radius)*1.4))]',
              'data-ending-style:opacity-0 data-ending-style:duration-[200ms,120ms] data-ending-style:delay-[0ms,80ms] data-ending-style:[clip-path:inset(0_0_100%_0_round_calc(var(--radius)*1.4))]',
              'motion-reduce:transition-[opacity] motion-reduce:data-ending-style:[clip-path:none] motion-reduce:data-starting-style:[clip-path:none]',
              className,
            )}
            {...props}
          />
        }
      >
        <ul
          className={cn(
            'flex flex-col gap-0.5',
            // They arrive one after another, and every one can be pressed from the first frame.
            '*:transition-[translate,opacity] *:duration-250 *:ease-snap *:nth-2:delay-25 *:nth-3:delay-50 *:nth-4:delay-75 *:nth-5:delay-100 *:nth-[n+6]:delay-125',
            'group-data-starting-style/menu:*:-translate-y-2 group-data-starting-style/menu:*:opacity-0 motion-reduce:*:translate-y-0!',
          )}
        >
          {children}
        </ul>
      </CollapsiblePrimitive.Panel>
    </PlaceContext>
  );
}

export { Navbar, NavbarActions, NavbarBrand, NavbarContent, NavbarItem, NavbarMenu, NavbarMenuToggle };
