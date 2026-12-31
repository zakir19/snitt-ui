import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Spinner } from './spinner.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Spinner', () => {
  it('names what is loading', async () => {
    await render(<Spinner label="Loading orders" />);
    await expect.element(page.getByRole('status')).toHaveTextContent('Loading orders');
  });

  it('is hidden from screen readers when the label is empty', async () => {
    const { container } = await render(<Spinner label="" />);
    expect(container.querySelector('[data-slot=spinner]')?.getAttribute('aria-hidden')).toBe('true');
    expect(page.getByRole('status').query()).toBeNull();
  });

  it('takes its default label from LocaleProvider', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ spinner: { loading: 'Laddar' } }}>
        <Spinner />
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('status')).toHaveTextContent('Laddar');
  });
});
