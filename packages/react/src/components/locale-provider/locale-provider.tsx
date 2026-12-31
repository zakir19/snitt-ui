'use client';

import { DirectionProvider } from '@base-ui/react/direction-provider';
import { createContext, use, useMemo, type ReactNode } from 'react';
import type { Label } from '../../lib/labels.ts';

export type Direction = 'ltr' | 'rtl';

/** Built-in texts to replace, by component and then by name. */
export type LabelOverrides = Record<string, Record<string, Label>>;

interface LocaleContextValue {
  locale: string;
  direction: Direction;
  labels: LabelOverrides;
}

const RTL_SCRIPTS = new Set(['Adlm', 'Arab', 'Hebr', 'Mand', 'Nkoo', 'Rohg', 'Samr', 'Syrc', 'Thaa']);

const LocaleContext = createContext<LocaleContextValue>({ locale: 'en-US', direction: 'ltr', labels: {} });

function directionOf(locale: string): Direction {
  // The script decides, not the language: Punjabi is written both ways, and `ar-Latn` is left to right.
  try {
    return RTL_SCRIPTS.has(new Intl.Locale(locale).maximize().script ?? '') ? 'rtl' : 'ltr';
  } catch {
    return 'ltr';
  }
}

export interface LocaleProviderProps {
  /**
   * Language and region for dates, numbers, sorting and week start, as a BCP 47
   * tag such as `sv-SE`. Set the same value on the `lang` attribute of `<html>`.
   */
  locale: string;
  /**
   * Reading direction. Worked out from the locale when you leave it out. Set the
   * same value on the `dir` attribute of `<html>`.
   */
  direction?: Direction;
  /**
   * Your translations of the texts built into components, for example
   * `{ pagination: { next: 'Nästa sida' } }`. Anything missing stays in English.
   */
  labels?: LabelOverrides;
  children: ReactNode;
}

/** Sets the language, reading direction and built-in texts for everything inside it. */
function LocaleProvider({ locale, direction = directionOf(locale), labels, children }: LocaleProviderProps) {
  const value = useMemo(() => ({ locale, direction, labels: labels ?? {} }), [locale, direction, labels]);
  return (
    <LocaleContext value={value}>
      <DirectionProvider direction={direction}>{children}</DirectionProvider>
    </LocaleContext>
  );
}

/**
 * The current locale. Without a provider it is `en-US` rather than the
 * browser's, because the server would render something else and hydration would
 * fail.
 */
function useLocale(): string {
  return use(LocaleContext).locale;
}

function useDirection(): Direction {
  return use(LocaleContext).direction;
}

/**
 * The texts of one component: its defaults, then the provider's translations,
 * then the ones passed to this instance.
 */
function useLabels<T extends object>(component: string, defaults: T, own?: Partial<T>): T {
  const shared = use(LocaleContext).labels[component] as Partial<T> | undefined;
  return useMemo(() => ({ ...defaults, ...shared, ...own }), [defaults, shared, own]);
}

export { LocaleProvider, useDirection, useLabels, useLocale };
