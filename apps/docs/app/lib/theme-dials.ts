import { createTheme, DEFAULT_THEME, themeToCss, type ThemeOptions } from '@snitt-ui/react/theme';
import { useSyncExternalStore } from 'react';
import { CSS_KEY, ELEMENT } from './dials-script.ts';

/**
 * The theme someone is trying out. It covers the whole site and survives a
 * reload, so the documentation can be read in your own colours.
 */
const KEY = 'snitt-dials';
export type Dials = Pick<Required<ThemeOptions>, 'brand' | 'neutral' | 'radius' | 'cut' | 'density' | 'contrast'>;
export const DEFAULT_DIALS = DEFAULT_THEME as Dials;

let dials: Dials = DEFAULT_DIALS;
let restored = false;
const listeners = new Set<() => void>();

const isDefault = (value: Dials): boolean =>
  (Object.keys(DEFAULT_DIALS) as (keyof Dials)[]).every((key) => value[key] === DEFAULT_DIALS[key]);

/**
 * Twice each, so that it also wins over a stylesheet that comes later: the documentation's is
 * only fetched when somebody leaves the home page. An area that always stays light follows too.
 */
const dialsToCss = (value: Dials): string => themeToCss(createTheme(value), { selector: ':root:root, .light.light', darkSelector: '.dark.dark' });

function apply(): void {
  const old = document.getElementById(ELEMENT);
  if (isDefault(dials)) {
    old?.remove();
    return;
  }
  const style = old ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: ELEMENT }));
  style.textContent = dialsToCss(dials);
}

function restore(): void {
  if (restored) return;
  restored = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Dials> | null;
    if (saved) dials = { ...DEFAULT_DIALS, ...saved };
    apply();
  } catch {
    // A blocked or broken store only means starting from the default theme.
    dials = DEFAULT_DIALS;
  }
}

export function setDials(change: Partial<Dials>): void {
  restore();
  dials = { ...dials, ...change };
  apply();
  try {
    if (isDefault(dials)) {
      localStorage.removeItem(CSS_KEY);
      localStorage.removeItem(KEY);
    } else {
      localStorage.setItem(CSS_KEY, dialsToCss(dials));
      localStorage.setItem(KEY, JSON.stringify(dials));
    }
  } catch {
    // It still works until the page is closed.
  }
  for (const listener of listeners) listener();
}

/** A preview in a frame follows the page around it. */
function followOthers(event: StorageEvent): void {
  if (event.key !== KEY && event.key !== null) return;
  restored = false;
  dials = DEFAULT_DIALS;
  restore();
  apply();
  for (const listener of listeners) listener();
}

export const resetDials = (): void => setDials(DEFAULT_DIALS);

export function useDials(): Dials {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      if (listeners.size === 1) window.addEventListener('storage', followOthers);
      restore();
      if (!isDefault(dials)) listener();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', followOthers);
      };
    },
    () => dials,
    () => DEFAULT_DIALS,
  );
}
