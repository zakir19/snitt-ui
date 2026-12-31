'use client';

import {
  createContext,
  use,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { createTheme, themeToCss, type ThemeOptions } from '../../theme/index.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type ThemeSetting = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const DARK = '(prefers-color-scheme: dark)';
const CHANGE = 'snitt-theme';

/** Holds the choice only while storage refuses it, as in some private windows. */
const memory = new Map<string, string>();

const isSetting = (value: unknown): value is ThemeSetting => value === 'light' || value === 'dark' || value === 'system';

function read(key: string): ThemeSetting | undefined {
  let value = memory.get(key) ?? null;
  try {
    value ??= window.localStorage.getItem(key);
  } catch {
    // Blocked: only what was chosen on this page is known.
  }
  return isSetting(value) ? value : undefined;
}

function write(key: string, value: ThemeSetting): void {
  try {
    window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
    // The choice then lasts as long as the page does.
  }
  window.dispatchEvent(new Event(CHANGE));
}

function subscribe(onChange: () => void): () => void {
  // `storage` is how other tabs are heard. It never fires in the tab that wrote.
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

/** The class next-themes uses, and `color-scheme` for scrollbars and native controls. */
function apply(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle('light', theme === 'light');
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
}

/** A blade crosses the page from the side the button is on, with the new theme behind it. */
function wipe(update: () => void, origin: Element): void {
  const root = document.documentElement;
  const box = origin.getBoundingClientRect();
  const fromRight = box.left + box.width / 2 > window.innerWidth / 2;
  root.setAttribute('data-snitt-wipe', '');
  const transition = document.startViewTransition(update);
  const done = (): void => {
    root.removeAttribute('data-snitt-wipe');
    root.removeAttribute('data-snitt-still');
  };
  transition.ready
    .then(() => {
      const timing = { duration: 420, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'both' } as const;
      root.animate(
        { clipPath: [fromRight ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', 'inset(0 0 0 0)'] },
        { ...timing, pseudoElement: '::view-transition-new(root)' },
      );
      root.animate(
        {
          clipPath: fromRight
            ? ['inset(0 0 0 0)', 'inset(0 calc(100% + 2px) 0 0)']
            : ['inset(0 0 0 0)', 'inset(0 0 0 calc(100% + 2px))'],
        },
        { ...timing, pseudoElement: '::view-transition-old(root)' },
      );
    })
    .catch(() => undefined);
  transition.finished.then(done, done);
}

export interface ThemeState {
  /** What was chosen. */
  theme: ThemeSetting;
  /** What is on screen. Undefined until the page is interactive, because the server cannot know. */
  resolvedTheme: ResolvedTheme | undefined;
  /** What the operating system asks for. Undefined until the page is interactive. */
  systemTheme: ResolvedTheme | undefined;
  /** Chooses a theme. With `origin`, the new one wipes across the page from that element. */
  setTheme: (theme: ThemeSetting, origin?: Element) => void;
}

interface StoreOptions {
  storageKey: string;
  defaultTheme: ThemeSetting;
  forcedTheme?: ResolvedTheme | undefined;
  animate: boolean;
  onThemeChange?: ((theme: ThemeSetting) => void) | undefined;
}

function useThemeStore({ storageKey, defaultTheme, forcedTheme, animate, onThemeChange }: StoreOptions): ThemeState {
  const hydrated = useHydrated();
  const theme = useSyncExternalStore(
    subscribe,
    () => read(storageKey) ?? defaultTheme,
    () => defaultTheme,
  );
  const prefersDark = useMediaQuery(DARK);
  const systemTheme: ResolvedTheme | undefined = hydrated ? (prefersDark ? 'dark' : 'light') : undefined;
  const resolvedTheme = hydrated ? (forcedTheme ?? (theme === 'system' ? systemTheme : theme)) : undefined;

  const setTheme = useCallback(
    (next: ThemeSetting, origin?: Element) => {
      const root = document.documentElement;
      const system = window.matchMedia(DARK).matches ? 'dark' : 'light';
      const resolved = forcedTheme ?? (next === 'system' ? system : next);
      const changes = !root.classList.contains(resolved);
      const update = (): void => {
        flushSync(() => write(storageKey, next));
        apply(resolved);
        onThemeChange?.(next);
      };
      if (!changes) return update();

      root.setAttribute('data-snitt-still', '');
      if (animate && origin && typeof document.startViewTransition === 'function' && !prefersReducedMotion()) {
        return wipe(update, origin);
      }
      update();
      // The new colours have to be in before transitions may run again.
      void window.getComputedStyle(root).opacity;
      requestAnimationFrame(() => root.removeAttribute('data-snitt-still'));
    },
    [storageKey, forcedTheme, animate, onThemeChange],
  );

  return useMemo(() => ({ theme, resolvedTheme, systemTheme, setTheme }), [theme, resolvedTheme, systemTheme, setTheme]);
}

const ThemeContext = createContext<ThemeState | null>(null);

/**
 * The chosen theme and a way to change it. Without a `ThemeProvider` it works
 * with the same defaults.
 */
function useTheme(): ThemeState {
  const provided = use(ThemeContext);
  const own = useThemeStore({ storageKey: 'theme', defaultTheme: 'system', animate: true });
  return provided ?? own;
}

export interface ThemeScriptProps {
  /**
   * Where the choice is kept in `localStorage`.
   * @default 'theme'
   */
  storageKey?: string;
  /**
   * Used until someone chooses.
   * @default 'system'
   */
  defaultTheme?: ThemeSetting;
  /** Shows this theme whatever was chosen. */
  forcedTheme?: ResolvedTheme;
  /** For a content security policy that only runs scripts with a nonce. */
  nonce?: string;
}

/** `<` would let a value end the script element early. */
const literal = (value: string | null): string => JSON.stringify(value).replace(/</g, '\\u003c');

/**
 * Sets the theme class before anything is painted, so a dark page never flashes
 * light. `ThemeProvider` includes it. Put it in `<head>` yourself only if your
 * provider renders late.
 */
function ThemeScript({ storageKey = 'theme', defaultTheme = 'system', forcedTheme, nonce }: ThemeScriptProps) {
  // React does not run scripts it creates in the browser, and warns about them.
  if (useHydrated()) return null;
  const code = `(function(k,d,f){var s;try{s=localStorage.getItem(k)}catch(e){}var t=s==='light'||s==='dark'||s==='system'?s:d;var m=f||(t==='system'?(matchMedia('${DARK}').matches?'dark':'light'):t);var r=document.documentElement;r.classList.remove('light','dark');r.classList.add(m);r.style.colorScheme=m})(${literal(storageKey)},${literal(defaultTheme)},${literal(forcedTheme ?? null)})`;
  return (
    <script data-slot="theme-script" nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: code }} />
  );
}

export interface ThemeProviderProps extends ThemeScriptProps {
  /**
   * Wipes the new theme across the page when it is changed from a button, in
   * browsers that have view transitions.
   * @default true
   */
  animate?: boolean;
  /** Called with every new choice made on this page. */
  onThemeChange?: (theme: ThemeSetting) => void;
  children?: ReactNode;
}

/**
 * Light, dark or the system’s choice for the whole page, as a class on
 * `<html>`. Add `suppressHydrationWarning` to that element.
 */
function ThemeProvider({
  storageKey = 'theme',
  defaultTheme = 'system',
  forcedTheme,
  nonce,
  animate = true,
  onThemeChange,
  children,
}: ThemeProviderProps) {
  const state = useThemeStore({ storageKey, defaultTheme, forcedTheme, animate, onThemeChange });
  const { resolvedTheme } = state;

  // Also when the system or another tab changes it.
  useLayoutEffect(() => {
    if (resolvedTheme) apply(resolvedTheme);
  }, [resolvedTheme]);

  return (
    <ThemeContext value={state}>
      <ThemeScript
        storageKey={storageKey}
        defaultTheme={defaultTheme}
        {...(forcedTheme ? { forcedTheme } : null)}
        {...(nonce ? { nonce } : null)}
      />
      {children}
    </ThemeContext>
  );
}

const defaultLabels = { toggle: 'Dark theme' };

export interface ThemeToggleProps extends Omit<ButtonProps, 'children'> {
  /** Replaces the built-in name. */
  labels?: Partial<typeof defaultLabels>;
}

/** Switches between light and dark. The sun becomes a moon and the page follows. */
function ThemeToggle({ labels: own, variant = 'ghost', size = 'icon', onClick, ...props }: ThemeToggleProps) {
  const labels = useLabels('theme-provider', defaultLabels, own);
  const { resolvedTheme, setTheme } = useTheme();
  const provided = use(ThemeContext);
  const dark = resolvedTheme === 'dark';

  // Without a provider nothing else puts the class on the page, and the toggle
  // would say “on” over a light one.
  useLayoutEffect(() => {
    if (!provided && resolvedTheme) apply(resolvedTheme);
  }, [provided, resolvedTheme]);
  return (
    <Button
      data-slot="theme-toggle"
      variant={variant}
      size={size}
      aria-label={labels.toggle}
      aria-pressed={dark}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // From the keyboard it changes at once.
        setTheme(dark ? 'light' : 'dark', event.detail > 0 ? event.currentTarget : undefined);
      }}
      {...props}
    >
      {/* Mounted again once the mode is known, so a dark page does not play a sunset on load. */}
      <AnimatedIcon key={resolvedTheme ? 'known' : 'unknown'} name="moon" active={dark} className="size-4.5" />
    </Button>
  );
}

export interface ThemeProps extends ComponentProps<'div'>, ThemeOptions {
  /** Holds this part in one mode. Without it, it follows the page. */
  mode?: ResolvedTheme;
  /** For a content security policy that only allows styles with a nonce. */
  nonce?: string;
}

/**
 * Gives one part of the page its own brand colour, corners, cut or density.
 * Popups are placed outside it and keep the page’s theme.
 */
function Theme({
  brand,
  neutral,
  radius,
  cut,
  density,
  contrast,
  mode,
  nonce,
  className,
  children,
  ...props
}: ThemeProps) {
  const id = useId();
  const css = useMemo(() => {
    const options = { brand, neutral, radius, cut, density, contrast };
    const given = Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));
    const own = `[data-snitt-theme="${id}"]`;
    return themeToCss(createTheme(given), {
      selector: own,
      darkSelector: `.dark ${own}:not(.light), ${own}.dark`,
    });
  }, [id, brand, neutral, radius, cut, density, contrast]);

  return (
    <div data-slot="theme" data-snitt-theme={id} className={cn(mode, 'text-foreground', className)} {...props}>
      <style nonce={nonce} suppressHydrationWarning>
        {css}
      </style>
      {children}
    </div>
  );
}

export { Theme, ThemeProvider, ThemeScript, ThemeToggle, useTheme };
