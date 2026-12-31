import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import Cart from './cart.tsx';

describeBlock('cart', Cart);

const button = (name: string) => page.getByRole('button', { name, exact: true });

describe('the cart', () => {
  it('keeps the place of a removed line, with focus on undo, and puts it back', async () => {
    await render(<Cart />);
    await userEvent.click(button('Remove Merino socks'));
    await expect.element(button('Undo removing Merino socks')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(button('Remove Merino socks')).toHaveFocus();
  });

  it('counts towards free delivery as things are added', async () => {
    await render(<Cart />);
    await expect.element(page.getByText('more for free delivery', { exact: false })).toBeVisible();
    await userEvent.click(button('Add Liner gloves'));
    await userEvent.click(button('Add Insulated bottle'));
    await expect.element(page.getByText('Delivery is free')).toBeVisible();
    await expect.element(button('Remove Insulated bottle')).toHaveFocus();
  });

  it('refuses a wrong code and takes the right one', async () => {
    await render(<Cart />);
    const field = page.getByRole('textbox', { name: 'Discount code' });
    await userEvent.fill(field, 'fjall');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('That code does not work', { exact: false })).toBeVisible();
    await userEvent.fill(field, 'fjall10');
    await userEvent.keyboard('{Enter}');
    await expect.element(button('Remove code FJALL10')).toHaveFocus();
    await expect.element(page.getByText('Discount, 10%')).toBeVisible();
  });

  it('shows an empty cart and can put it all back', async () => {
    await render(<Cart />);
    for (const name of ['Wool base layer', 'Merino socks', 'Ribbed wool beanie']) await userEvent.click(button(`Remove ${name}`));
    await expect.element(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
    await userEvent.click(button('Put everything back'));
    await expect.element(button('Remove Wool base layer')).toHaveFocus();
  });
});
