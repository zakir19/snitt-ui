import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import Catalog from './catalog.tsx';

describeBlock('catalog', Catalog);

const count = (text: string) => page.getByRole('heading', { level: 2, name: text });
const names = () =>
  [...document.querySelectorAll('li:not([data-ghost]) article h3')].map((heading) => heading.textContent);

describe('the product list', () => {
  it('narrows by size and colour, and each filter can be taken off again', async () => {
    await page.viewport(1280, 860);
    await render(<Catalog />);
    await expect.element(count('14 products')).toBeVisible();
    await userEvent.click(page.getByRole('checkbox', { name: 'Rust' }));
    await userEvent.click(page.getByRole('button', { name: 'XS', exact: true }));
    await expect.element(count('3 products')).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Remove Size XS' }));
    await expect.element(count('6 products')).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Clear all' }));
    await expect.element(count('14 products')).toHaveFocus();
  });

  it('moves to the results when the last tag goes', async () => {
    await page.viewport(1280, 860);
    await render(<Catalog />);
    await userEvent.click(page.getByRole('checkbox', { name: 'Rust' }));
    await userEvent.click(page.getByRole('button', { name: 'Remove Rust' }));
    await expect.element(count('14 products')).toHaveFocus();
  });

  it('moves the products that stay to their new places', async () => {
    await page.viewport(1280, 860);
    await render(<Catalog />);
    const shell = page.getByRole('heading', { name: 'Fj\u00e4ll shell jacket' }).element().closest('li')!;
    await userEvent.click(page.getByRole('radio', { name: 'Jackets' }));
    // It goes from the third place to the second, so something has to be carrying it.
    await expect.poll(() => shell.getAnimations().length).toBeGreaterThan(0);
  });

  it('sorts by price', async () => {
    await page.viewport(1280, 860);
    await render(<Catalog />);
    await userEvent.click(page.getByRole('combobox', { name: 'Sort by' }));
    await userEvent.click(page.getByRole('option', { name: 'Price, low to high' }));
    await expect.poll(() => names()[0]).toBe('Merino socks');
  });

  it('says so when nothing matches, and gives everything back', async () => {
    await page.viewport(1280, 860);
    await render(<Catalog />);
    await userEvent.click(page.getByRole('radio', { name: 'Trousers' }));
    await userEvent.click(page.getByRole('checkbox', { name: 'Rust' }));
    await expect.element(page.getByText('Nothing matches')).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Show everything' }));
    await expect.element(count('14 products')).toBeVisible();
  });

  it('shows the rest and continues there', async () => {
    await page.viewport(1280, 860);
    await render(<Catalog />);
    expect(names()).toHaveLength(12);
    await userEvent.click(page.getByRole('button', { name: 'Show more' }));
    await expect.poll(() => names().length).toBe(14);
    await expect.element(page.getByRole('button', { name: 'Add Liner gloves' })).toHaveFocus();
  });

  it('asks for a size before adding a jacket', async () => {
    await page.viewport(1280, 860);
    await render(<Catalog />);
    await userEvent.click(page.getByRole('button', { name: 'Add Lodge vest' }));
    await userEvent.click(page.getByRole('dialog').getByRole('button', { name: 'M', exact: true }));
    await expect.element(page.getByText('Lodge vest, Moss, size M').first()).toBeInTheDocument();
    await expect.element(page.getByText('1 in your cart')).toBeInTheDocument();
  });

  it('keeps the filters in a drawer on a phone', async () => {
    await page.viewport(375, 812);
    await render(<Catalog />);
    await userEvent.click(page.getByRole('button', { name: 'Filters' }));
    await userEvent.click(page.getByRole('checkbox', { name: 'Sand' }));
    await userEvent.click(page.getByRole('button', { name: 'Show 7 products' }));
    await expect.element(count('7 products')).toBeVisible();
  });
});
