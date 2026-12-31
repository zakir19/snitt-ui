import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { fillLabel } from '../../lib/labels.ts';
import { LocaleProvider, useDirection, useLabels, useLocale } from './locale-provider.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const DEFAULTS = { next: 'Next', previous: 'Previous', page: 'Page {page}' };

function Probe({ own }: { own?: Partial<typeof DEFAULTS> }) {
  const labels = useLabels('pagination', DEFAULTS, own);
  const locale = useLocale();
  return (
    <output>
      {[locale, useDirection(), labels.previous, labels.next, fillLabel(locale, labels.page, { page: 2 })].join(' | ')}
    </output>
  );
}

describe('LocaleProvider', () => {
  it('falls back to US English without a provider', async () => {
    await render(<Probe />);
    await expect.element(page.getByRole('status')).toHaveTextContent('en-US | ltr | Previous | Next | Page 2');
  });

  it('works out right to left from the language', async () => {
    await render(
      <LocaleProvider locale="ar-EG">
        <Probe />
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('status')).toMatchTextContent(/^ar-EG \| rtl/);
  });

  it('merges texts: defaults, then provider, then the component', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ pagination: { next: 'Nästa', page: 'Sida {page}' } }}>
        <Probe own={{ previous: 'Bakåt' }} />
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('status')).toMatchTextContent(/Bakåt \| Nästa \| Sida 2$/);
  });

  it.each([
    ['pa-PK', 'rtl'],
    ['ks', 'rtl'],
    ['ar-Latn', 'ltr'],
    ['pa-IN', 'ltr'],
    ['he', 'rtl'],
  ])('reads the direction of %s from how it is written', async (locale, direction) => {
    await render(
      <LocaleProvider locale={locale}>
        <Probe />
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('status')).toMatchTextContent(new RegExp(`\\| ${direction} \\|`));
  });
});
