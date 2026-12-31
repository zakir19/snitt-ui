import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Onboarding from './onboarding.tsx';

describeBlock('onboarding', Onboarding);

const next = (): Promise<void> => userEvent.click(page.getByRole('button', { name: 'Continue', exact: true }));
const preview = () => page.getByRole('region', { name: 'Preview' });

describe('setting up a shop', () => {
  it('shows the name and address in the preview as they are typed', async () => {
    await render(<Onboarding />);
    await userEvent.fill(page.getByRole('textbox', { name: 'Shop name' }), 'Åre Outdoor');
    await expect.element(preview().getByText('Åre Outdoor', { exact: true })).toBeVisible();
    await expect.element(preview().getByText('are-outdoor.example')).toBeVisible();
  });

  it('does not go on without a name', async () => {
    await render(<Onboarding />);
    await userEvent.fill(page.getByRole('textbox', { name: 'Shop name' }), '');
    await next();
    await expect.element(page.getByText('Write what your shop is called.')).toBeVisible();
  });

  it('walks to an open shop, with the focus on each new heading', async () => {
    await render(<Onboarding />);
    await next();
    await expect.element(page.getByRole('heading', { name: 'Choose a look' })).toHaveFocus();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.click(page.getByRole('radio', { name: 'Rust' }));
    await next();
    await userEvent.fill(page.getByRole('textbox', { name: 'Product name' }), 'Wool base layer');
    await next();
    await expect.element(page.getByText('Write what it costs.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Price with VAT' }), '649');
    await userEvent.tab();
    await next();
    await expect.element(page.getByRole('heading', { name: 'Set up delivery' })).toHaveFocus();
    await expect.element(preview().getByText('Wool base layer')).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Open shop' }));
    await expect.element(page.getByRole('heading', { name: 'Your shop is open' })).toHaveFocus();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('needs a way to deliver before it opens', async () => {
    await render(<Onboarding />);
    await next();
    await next();
    await userEvent.fill(page.getByRole('textbox', { name: 'Product name' }), 'Wool base layer');
    await userEvent.fill(page.getByRole('textbox', { name: 'Price with VAT' }), '649');
    await userEvent.tab();
    await next();
    await userEvent.click(page.getByRole('checkbox', { name: 'Home delivery' }));
    await userEvent.click(page.getByRole('checkbox', { name: 'Parcel locker' }));
    await expect.element(preview().getByText('No way to get an order yet')).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Open shop' }));
    await expect.element(page.getByRole('alert').getByText('Choose at least one way', { exact: false })).toBeVisible();
  });
});
