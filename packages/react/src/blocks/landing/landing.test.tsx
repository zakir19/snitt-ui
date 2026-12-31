import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Landing from './landing.tsx';

describeBlock('landing', Landing);

const status = () => page.getByRole('status').filter({ hasText: 'kr' });

describe('pricing a repair', () => {
  it('adds up what is ticked and says when it is back', async () => {
    await render(<Landing />);
    await expect.element(status()).toMatchTextContent('days');
    await userEvent.click(page.getByRole('checkbox', { name: 'Replace the main zip' }));
    await expect.element(page.getByRole('list', { name: 'Your estimate' })).toMatchTextContent('Replace the main zip');
    await expect.element(status()).toMatchTextContent('570');
  });

  it('cannot book with nothing ticked', async () => {
    await render(<Landing />);
    await userEvent.click(page.getByRole('checkbox', { name: 'Patch a tear' }));
    await expect.element(page.getByText('the price shows here', { exact: false })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Book this repair' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps a choice for each garment', async () => {
    await render(<Landing />);
    await userEvent.click(page.getByRole('radio', { name: 'Pack' }));
    await userEvent.click(page.getByRole('checkbox', { name: 'Fit a new buckle' }));
    await userEvent.click(page.getByRole('radio', { name: 'Jacket' }));
    await expect.element(page.getByRole('checkbox', { name: 'Patch a tear' })).toBeChecked();
  });

  it('books it and gives a tag number', async () => {
    await render(<Landing />);
    await userEvent.click(page.getByRole('button', { name: 'Book this repair' }));
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.fill(page.getByRole('textbox', { name: 'Name' }), 'Aksel Berg');
    await userEvent.fill(page.getByRole('textbox', { name: 'Email' }), 'aksel@kundmail.example');
    await userEvent.click(page.getByRole('button', { name: 'Send booking' }));
    await expect.element(page.getByRole('dialog', { name: /Booked as R-2418/ })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Done' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Book this repair' })).toHaveFocus();
  });

  it('walks through the steps', async () => {
    await render(<Landing />);
    await userEvent.click(page.getByRole('button', { name: 'Next step' }));
    await expect.element(page.getByRole('button', { name: /We look and price it/ })).toHaveAttribute('aria-current', 'step');
  });
});
