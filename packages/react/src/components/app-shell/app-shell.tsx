'use client';

import { useRender } from '@base-ui/react/use-render';
import {
  createContext,
  use,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHotkey } from '../../hooks/use-hotkey.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { Drawer, DrawerContent, DrawerTitle } from '../drawer/drawer.tsx';
import { toAriaKeys, useAppleKeys } from '../kbd/kbd.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type AppShellPanel = 'sidebar' | 'aside';

const defaultLabels = {
  skip: 'Skip to content',
  sidebar: 'Sidebar',
  aside: 'Details',
  toggleSidebar: 'Toggle sidebar',
  toggleAside: 'Toggle details',
};

export type AppShellLabels = typeof defaultLabels;

interface PanelState {
  /** Whether the column is open on a wide screen. */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Whether the screen is too narrow for a column, so it is a drawer. */
  narrow: boolean;
  /** Whether that drawer is open. */
  openNarrow: boolean;
  setOpenNarrow: (open: boolean) => void;
}

interface ShellState {
  id: string;
  labels: AppShellLabels;
  sidebar: PanelState;
  aside: PanelState;
  shortcuts: Record<AppShellPanel, string | null>;
  toggle: (panel: AppShellPanel) => void;
  root: RefObject<HTMLDivElement | null>;
  main: RefObject<HTMLElement | null>;
}

const ShellContext = createContext<ShellState | null>(null);

function useShell(): ShellState {
  const state = use(ShellContext);
  if (!state) throw new Error('App shell parts belong inside <AppShell>.');
  return state;
}

export interface AppShellProps extends ComponentProps<'div'> {
  /** Controls the sidebar column. */
  sidebarOpen?: boolean;
  /**
   * Whether the sidebar starts open.
   * @default true
   */
  defaultSidebarOpen?: boolean;
  /** Called when the sidebar column opens or closes. */
  onSidebarOpenChange?: (open: boolean) => void;
  /**
   * Controls the column at the far side. On a small screen it opens and closes
   * the drawer too, except that nothing covers the page by itself on load.
   */
  asideOpen?: boolean;
  /**
   * Whether the column at the far side starts open.
   * @default true
   */
  defaultAsideOpen?: boolean;
  /** Called when the column at the far side opens or closes. */
  onAsideOpenChange?: (open: boolean) => void;
  /**
   * The keys that toggle the sidebar. `null` turns the shortcut off.
   * @default 'mod+b'
   */
  sidebarShortcut?: string | null;
  /**
   * The keys that toggle the far column.
   * @default null
   */
  asideShortcut?: string | null;
  /**
   * Below this the sidebar is a drawer.
   * @default '(max-width: 767px)'
   */
  sidebarDrawerQuery?: string;
  /**
   * Below this the far column is a drawer.
   * @default '(max-width: 1023px)'
   */
  asideDrawerQuery?: string;
  /** The built-in texts, for translation. */
  labels?: Partial<AppShellLabels>;
}

/**
 * The frame of an app: one block the size of the window, cut into a header,
 * columns and a footer. Each region scrolls on its own.
 */
function AppShell({
  sidebarOpen,
  defaultSidebarOpen = true,
  onSidebarOpenChange,
  asideOpen,
  defaultAsideOpen = true,
  onAsideOpenChange,
  sidebarShortcut = 'mod+b',
  asideShortcut = null,
  sidebarDrawerQuery = '(max-width: 767px)',
  asideDrawerQuery = '(max-width: 1023px)',
  labels: labelsProp,
  className,
  children,
  ...props
}: AppShellProps) {
  const id = useId();
  const labels = useLabels('app-shell', defaultLabels, labelsProp);
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const sidebarNarrow = useMediaQuery(sidebarDrawerQuery);
  const asideNarrow = useMediaQuery(asideDrawerQuery);
  const [left, setLeft] = useControllableState({ value: sidebarOpen, defaultValue: defaultSidebarOpen, onChange: onSidebarOpenChange });
  const [right, setRight] = useControllableState({ value: asideOpen, defaultValue: defaultAsideOpen, onChange: onAsideOpenChange });
  const [leftNarrow, setLeftNarrow] = useState(false);
  const [rightNarrow, setRightNarrow] = useState(false);
  // Details are opened from the page, by picking something, so the app's own
  // state has to reach the drawer as well.
  const controlled = asideOpen !== undefined;
  const [lastAside, setLastAside] = useState(asideOpen);
  if (asideOpen !== lastAside) {
    setLastAside(asideOpen);
    if (asideNarrow && controlled) setRightNarrow(asideOpen);
  }
  // A shortcut is used many times a day, so it does not wait for an animation.
  const [instant, setInstant] = useState(false);

  const state = useMemo<ShellState>(() => {
    const column = (panel: AppShellPanel, set: (open: boolean) => void) => (open: boolean): void => {
      setInstant(false);
      // What is about to fold away must not take focus with it.
      const region = root.current?.querySelector(`[data-slot="app-shell-${panel}"]`);
      if (!open && region?.contains(document.activeElement)) {
        root.current?.querySelector<HTMLElement>(`[data-slot="app-shell-trigger"][data-panel="${panel}"]`)?.focus();
      }
      set(open);
    };
    const sidebar: PanelState = {
      open: left,
      setOpen: column('sidebar', setLeft),
      narrow: sidebarNarrow,
      openNarrow: leftNarrow,
      setOpenNarrow: setLeftNarrow,
    };
    const aside: PanelState = {
      open: right,
      setOpen: column('aside', setRight),
      narrow: asideNarrow,
      openNarrow: rightNarrow,
      setOpenNarrow: (open) => {
        setRightNarrow(open);
        if (controlled && open !== right) setRight(open);
      },
    };
    return {
      id,
      labels,
      sidebar,
      aside,
      shortcuts: { sidebar: sidebarShortcut, aside: asideShortcut },
      toggle: (panel) => {
        const { narrow, openNarrow, setOpenNarrow, open, setOpen } = panel === 'sidebar' ? sidebar : aside;
        if (narrow) setOpenNarrow(!openNarrow);
        else setOpen(!open);
      },
      root,
      main,
    };
  }, [id, labels, left, right, leftNarrow, rightNarrow, sidebarNarrow, asideNarrow, controlled, sidebarShortcut, asideShortcut, setLeft, setRight]);

  const byKeys = (panel: AppShellPanel) => (): void => {
    state.toggle(panel);
    setInstant(true);
  };
  useHotkey(sidebarShortcut ?? 'mod+b', byKeys('sidebar'), { enabled: sidebarShortcut !== null });
  useHotkey(asideShortcut ?? 'mod+.', byKeys('aside'), { enabled: asideShortcut !== null });

  return (
    <ShellContext value={state}>
      <div
        ref={root}
        data-slot="app-shell"
        data-instant={instant || undefined}
        className={cn(
          'group/shell relative flex h-svh w-full min-w-0 flex-col bg-background p-1.5 text-foreground md:p-2',
          '[--app-shell-aside-width:17rem] [--app-shell-sidebar-width:15rem]',
          className,
        )}
        {...props}
      >
        <a
          href={`#${id}-main`}
          data-slot="app-shell-skip"
          className="sn-focus sr-only rounded-lg bg-foreground text-sm font-medium text-background focus:not-sr-only focus:absolute focus:inset-s-4 focus:top-4 focus:z-50 focus:px-3.5 focus:py-2"
          onClick={(event) => {
            // Focus moves without touching the address, which may belong to a router.
            event.preventDefault();
            main.current?.focus();
          }}
        >
          {labels.skip}
        </a>
        <div
          data-slot="app-shell-frame"
          className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] overflow-clip rounded-xl forced-colors:rounded-none"
        >
          {children}
        </div>
      </div>
    </ShellContext>
  );
}

const blockStyles = 'min-w-0 rounded-cut border border-transparent bg-card text-card-foreground';

/** The bar along the top. */
function AppShellHeader({ className, ...props }: ComponentProps<'header'>) {
  return (
    <header
      data-slot="app-shell-header"
      className={cn(blockStyles, 'col-span-full row-start-1 mb-[var(--cut,2px)] flex h-14 items-center gap-2 px-2.5', className)}
      {...props}
    />
  );
}

/** A line along the bottom: what is saved, who is online. */
function AppShellFooter({ className, ...props }: ComponentProps<'footer'>) {
  return (
    <footer
      data-slot="app-shell-footer"
      className={cn(
        blockStyles,
        'col-span-full row-start-3 mt-[var(--cut,2px)] flex min-h-9 items-center gap-3 px-4 py-1.5 text-xs text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export interface AppShellMainProps extends ComponentProps<'main'> {
  /** Use another element when the page already has its `<main>`. */
  render?: ReactElement;
}

/** The page itself. The skip link lands here. */
function AppShellMain({ render, className, ref, ...props }: AppShellMainProps) {
  const { id, main } = useShell();
  return useRender({
    defaultTagName: 'main',
    render: render as useRender.RenderProp,
    ref: [main, ref ?? null],
    props: {
      id: `${id}-main`,
      tabIndex: 0,
      'data-slot': 'app-shell-main',
      className: cn(
        blockStyles,
        'sn-focus-inset relative col-start-2 row-start-2 min-h-0 overflow-auto overscroll-contain',
        // Press a panel's button and the cut beside that panel opens at once.
        '[clip-path:inset(0_0_0_0_round_var(--radius-cut))] [transition:clip-path_var(--spring-press)] motion-reduce:transition-none',
        'motion-safe:group-has-[[data-panel=sidebar]:active]/shell:[clip-path:inset(0_0_0_5px_round_var(--radius-lg))]',
        'motion-safe:group-has-[[data-panel=aside]:active]/shell:[clip-path:inset(0_5px_0_0_round_var(--radius-lg))]',
        'motion-safe:rtl:group-has-[[data-panel=sidebar]:active]/shell:[clip-path:inset(0_5px_0_0_round_var(--radius-lg))]',
        'motion-safe:rtl:group-has-[[data-panel=aside]:active]/shell:[clip-path:inset(0_0_0_5px_round_var(--radius-lg))]',
        className,
      ),
      ...props,
    },
  });
}

export interface AppShellColumnProps extends ComponentProps<'div'> {
  /** Classes for the drawer it becomes on a small screen, for example `w-full` for a panel that needs all of it. */
  drawerClassName?: string;
}

interface ColumnProps extends AppShellColumnProps {
  panel: AppShellPanel;
}

/** A column that parts from the page along the cut, or a drawer on a small screen. */
function Column({ panel, className, drawerClassName, children, onClick, ...props }: ColumnProps) {
  const shell = useShell();
  const { open, narrow, openNarrow, setOpenNarrow } = shell[panel];
  const sidebar = panel === 'sidebar';
  const id = `${shell.id}-${panel}`;
  const name = shell.labels[panel];
  const Region = sidebar ? 'div' : 'aside';

  if (narrow) {
    const closeOnChoice = (event: MouseEvent<HTMLDivElement>): void => {
      onClick?.(event);
      // A new tab leaves this page where it is, so the drawer stays too.
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      const chosen = (event.target as Element).closest('a[href], [data-sidebar-choice]');
      if (chosen && !chosen.matches('[aria-haspopup], [aria-expanded]')) setOpenNarrow(false);
    };
    return (
      <Drawer side={sidebar ? 'inline-start' : 'inline-end'} open={openNarrow} onOpenChange={setOpenNarrow}>
        <DrawerContent id={id} className={cn('w-[min(19rem,calc(100%-3rem))]', drawerClassName)}>
          <DrawerTitle className="sr-only">{name}</DrawerTitle>
          <div
            data-slot={`app-shell-${panel}`}
            data-drawer=""
            className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pt-12', className)}
            onClick={sidebar ? closeOnChoice : onClick}
            {...props}
          >
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Region
      id={id}
      data-slot={`app-shell-${panel}`}
      data-state={open ? 'open' : 'closed'}
      aria-label={sidebar ? undefined : name}
      inert={!open}
      onClick={onClick}
      // The column is wider than its window while it moves, so what is in it
      // stands still and only the edge along the cut travels.
      className={cn(
        blockStyles,
        'row-start-2 flex min-h-0 overflow-clip',
        sidebar
          ? 'col-start-1 me-[var(--cut,2px)] w-(--app-shell-sidebar-width) justify-start max-md:hidden'
          : 'col-start-3 ms-[var(--cut,2px)] w-(--app-shell-aside-width) justify-end max-lg:hidden',
        // Visible at once when it opens, so focus can move into it in the same moment.
        '[transition:width_var(--spring-settle),margin_var(--spring-settle),border-width_var(--spring-settle)]',
        // Leaving is quicker than arriving.
        'data-[state=closed]:invisible data-[state=closed]:mx-0 data-[state=closed]:w-0 data-[state=closed]:border-x-0 data-[state=closed]:[transition:width_250ms_var(--ease-drawer),margin_250ms_var(--ease-drawer),border-width_250ms,visibility_250ms]',
        'in-data-instant:transition-none! motion-reduce:transition-none!',
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          'flex h-full min-h-0 shrink-0 flex-col overflow-y-auto overscroll-contain transition-opacity delay-60 duration-200 motion-reduce:delay-0',
          sidebar ? 'w-[calc(var(--app-shell-sidebar-width)-2px)]' : 'sn-focus-inset w-[calc(var(--app-shell-aside-width)-2px)]',
          !open && 'opacity-0 delay-0 duration-150',
        )}
        // Something that only has text in it must still be scrollable by keyboard.
        tabIndex={sidebar ? undefined : 0}
      >
        {children}
      </div>
    </Region>
  );
}

/** The column at the start: where you go. It holds the parts of Sidebar well. */
function AppShellSidebar(props: AppShellColumnProps) {
  return <Column panel="sidebar" data-part="app-shell-sidebar" {...props} />;
}

/** The column at the far side: details of what you picked. */
function AppShellAside(props: AppShellColumnProps) {
  return <Column panel="aside" data-part="app-shell-aside" {...props} />;
}

export interface AppShellTriggerProps extends Omit<ComponentProps<'button'>, 'children'> {
  /**
   * Which column it opens and closes.
   * @default 'sidebar'
   */
  panel?: AppShellPanel;
  children?: ReactNode;
}

/** Opens and closes a column. On a small screen it opens the drawer. */
function AppShellTrigger({ panel = 'sidebar', className, onClick, children, ...props }: AppShellTriggerProps) {
  const shell = useShell();
  const { open, narrow, openNarrow } = shell[panel];
  const apple = useAppleKeys();
  const expanded = narrow ? openNarrow : open;
  const shortcut = shell.shortcuts[panel];
  const sidebar = panel === 'sidebar';
  return (
    <button
      type="button"
      data-slot="app-shell-trigger"
      data-panel={panel}
      aria-label={sidebar ? shell.labels.toggleSidebar : shell.labels.toggleAside}
      aria-expanded={expanded}
      // While the drawer is closed there is nothing to point at.
      aria-controls={!narrow || openNarrow ? `${shell.id}-${panel}` : undefined}
      aria-keyshortcuts={shortcut ? toAriaKeys(shortcut, apple) : undefined}
      className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'sn-target relative shrink-0', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) shell.toggle(panel);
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
          className={cn(sidebar ? 'rtl:-scale-x-100' : '-scale-x-100 rtl:scale-x-100')}
        >
          <rect x="3" y="4" width="18" height="16" rx="3" />
          {/* The wall of the picture moves the way the real one does. */}
          <path
            d="M9.5 4v16"
            className={cn(
              'transition-transform duration-300 ease-drawer motion-reduce:transition-none',
              !expanded && '-translate-x-[2.5px]',
            )}
          />
        </svg>
      )}
    </button>
  );
}

export { AppShell, AppShellAside, AppShellFooter, AppShellHeader, AppShellMain, AppShellSidebar, AppShellTrigger };
