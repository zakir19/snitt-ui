import type { ReactNode } from 'react';
import { LocaleProvider, useLocale } from '@snitt-ui/react/locale-provider';

/** Only the direction changes, not the language, so the text stays readable. */
export function DirectionProviderLike({ rtl, children }: { rtl: boolean; children: ReactNode }) {
  const locale = useLocale();
  return (
    <LocaleProvider locale={locale} direction={rtl ? 'rtl' : 'ltr'}>
      {children}
    </LocaleProvider>
  );
}
