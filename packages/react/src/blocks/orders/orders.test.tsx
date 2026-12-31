import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Orders from './orders.tsx';

describeBlock('orders', Orders);

const desktop = async (): Promise<void> => {
  await page.viewport(1280, 860);
  await render(<Orders />);
};

const clean = async (): Promise<void> => {
  for (const mode of ['dark', 'light']) {
    document.documentElement.className = mode;
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
  }
};

describe('orders', () => {
  it('opens an order beside the list, moves it on, and gives the focus back', async () => {
    await desktop();
    const number = page.getByRole('button', { name: 'NL-1042', exact: true });
    await userEvent.click(number);
    await expect.element(page.getByRole('heading', { name: 'Order NL-1042' })).toHaveFocus();
    await clean();
    await userEvent.click(page.getByRole('button', { name: 'Mark as packed' }));
    await expect.element(page.getByRole('button', { name: 'Mark as sent' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(number).toHaveFocus();
    await expect.element(number).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the panel as a sheet on a phone', async () => {
    await page.viewport(375, 700);
    await render(<Orders />);
    await userEvent.click(page.getByRole('button', { name: 'NL-1042', exact: true }));
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await clean();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('button', { name: 'NL-1042', exact: true })).toHaveFocus();
  });

  it('saves a search as a view and comes back to it', async () => {
    await desktop();
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search' }), 'Maja');
    await userEvent.click(page.getByRole('button', { name: 'Save view' }));
    await userEvent.click(page.getByRole('button', { name: 'Save', exact: true }));
    await expect.element(page.getByText('Give the view a name.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Name' }), 'Maja');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(page.getByRole('tab', { name: /^All/ }));
    await expect.element(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    await userEvent.click(page.getByRole('tab', { name: /^Maja/ }));
    await expect.element(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('Maja');
  });

  it('packs several at once', async () => {
    await desktop();
    await userEvent.click(page.getByRole('checkbox', { name: 'Select row NL-1042' }));
    await userEvent.click(page.getByRole('checkbox', { name: 'Select row NL-1041' }));
    await userEvent.click(page.getByRole('button', { name: 'Mark as packed' }));
    await expect.element(page.getByText('2 orders marked as packed')).toBeVisible();
    await expect.element(page.getByRole('tab', { name: /^Packed/ })).toMatchTextContent('4');
  });

  it('asks for what a new order needs, then opens it', async () => {
    await desktop();
    await userEvent.click(page.getByRole('button', { name: 'New order' }));
    await userEvent.click(page.getByRole('button', { name: 'Create order' }));
    await expect.element(page.getByText('Write the customer’s name.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Customer' }), 'Jonas Ek');
    await userEvent.fill(page.getByRole('textbox', { name: 'Email' }), 'jonas.ek@post.example');
    await userEvent.click(page.getByRole('combobox', { name: 'Product' }));
    await userEvent.click(page.getByRole('option', { name: 'Vind fleece' }));
    await userEvent.click(page.getByRole('button', { name: 'Create order' }));
    await expect.element(page.getByRole('heading', { name: 'Order NL-1044' })).toBeVisible();
  });
});
