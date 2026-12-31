import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import ProductPage from './product.tsx';

describeBlock('product', ProductPage);

const addButton = () => page.getByRole('button', { name: 'Add to cart' });
const size = (name: string) => page.getByRole('radio', { name, exact: true });

describe('buying the jacket', () => {
  it('asks for a size first, and takes focus there', async () => {
    await render(<ProductPage />);
    await userEvent.click(addButton());
    await expect.element(page.getByText('Choose a size first.').first()).toBeVisible();
    await expect.element(size('XS')).toHaveFocus();
  });

  it('adds it, shows what was added and offers one more', async () => {
    await render(<ProductPage />);
    await userEvent.click(size('M'));
    await userEvent.click(addButton());
    await expect.element(page.getByText('In your cart')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Add one more' })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Remove Moss M from your cart' }));
    await expect.element(size('M')).toHaveFocus();
    await expect.element(addButton()).toBeVisible();
  });

  it('takes an address for a sold out size', async () => {
    await render(<ProductPage />);
    await userEvent.click(page.getByRole('radio', { name: 'XL, sold out' }));
    await userEvent.fill(page.getByRole('textbox', { name: 'Email me when size XL is back' }), 'maja@nordlund.example');
    await userEvent.click(page.getByRole('button', { name: 'Tell me' }));
    await expect.element(page.getByText('We will write when it is back.')).toBeVisible();
  });

  it('changes the pictures with the colour', async () => {
    await render(<ProductPage />);
    await userEvent.click(page.getByRole('radio', { name: 'Rust' }));
    await expect.element(page.getByRole('img', { name: 'Fjäll shell jacket in rust, from the front' })).toBeInTheDocument();
  });

  it('tells when it arrives, or how to write the postcode', async () => {
    await render(<ProductPage />);
    const code = page.getByRole('textbox', { name: 'When will it arrive?' });
    await userEvent.fill(code, '12');
    await userEvent.click(page.getByRole('button', { name: 'Check' }));
    await expect.element(page.getByText('Write five digits', { exact: false })).toBeVisible();
    await userEvent.fill(code, '83145');
    await userEvent.click(page.getByRole('button', { name: 'Check' }));
    await expect.element(page.getByText('PostNord to 831 45')).toBeVisible();
  });
});
