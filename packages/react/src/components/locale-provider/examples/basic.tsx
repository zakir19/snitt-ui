import { LocaleProvider, useLocale } from '@snitt-ui/react/locale-provider';

function Invoice() {
  const locale = useLocale();
  const total = new Intl.NumberFormat(locale, { style: 'currency', currency: 'SEK' }).format(12480.5);
  const due = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date('2026-07-01T00:00:00Z'),
  );
  return (
    <p className="rounded-lg bg-card p-4 text-sm" lang={locale}>
      <span className="font-medium">{total}</span>
      <br />
      <span className="text-muted-foreground">{due}</span>
    </p>
  );
}

export default function LocaleProviderBasic() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {['sv-SE', 'en-GB', 'ja-JP'].map((locale) => (
        <LocaleProvider key={locale} locale={locale}>
          <Invoice />
        </LocaleProvider>
      ))}
    </div>
  );
}
