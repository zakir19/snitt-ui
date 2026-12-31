import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { BarList } from './bar-list.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const data = [
  { name: 'Boots', value: 20 },
  { name: 'Socks', value: 80 },
  { name: 'Vests', value: 40 },
];

const names = (root: Element) => [...root.querySelectorAll('[data-slot=bar-list-item]:not([data-ghost]) [title]')].map((node) => node.textContent);
const shares = (root: Element) =>
  [...root.querySelectorAll<HTMLElement>('[data-slot=bar-list-bar]')].map((bar) => bar.style.getPropertyValue('--share'));

describe('BarList', () => {
  it('ranks the largest first and measures the rest against it', async () => {
    const { container } = await render(<BarList data={data} />);
    expect(names(container)).toEqual(['Socks', 'Vests', 'Boots']);
    expect(shares(container)).toEqual(['100.000%', '50.000%', '25.000%']);
  });

  it('keeps your order when asked, and follows new numbers', async () => {
    const { container, rerender } = await render(<BarList data={data} sort="none" />);
    expect(names(container)).toEqual(['Boots', 'Socks', 'Vests']);
    await rerender(<BarList data={[{ name: 'Boots', value: 90 }, ...data.slice(1)]} />);
    await expect.poll(() => names(container)).toEqual(['Boots', 'Socks', 'Vests']);
  });

  it('shows the rest on request without rescaling the bars, and folds again', async () => {
    const { container } = await render(<BarList data={data} limit={2} />);
    expect(names(container)).toEqual(['Socks', 'Vests']);
    const button = page.getByRole('button', { name: 'Show all 3' });
    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    (button.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(names(container)).toEqual(['Socks', 'Vests', 'Boots']);
    expect(shares(container)[0]).toBe('100.000%');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => names(container)).toEqual(['Socks', 'Vests']);
    await expect.element(page.getByRole('button', { name: 'Show all 3' })).toHaveFocus();
  });

  it('takes the plural form that fits how many there are', async () => {
    const labels = { showAll: { one: 'Show {count} row', other: 'Show all {count} rows' } };
    const { rerender } = await render(<BarList data={data.slice(0, 1)} limit={0} labels={labels} />);
    await expect.element(page.getByRole('button', { name: 'Show 1 row', exact: true })).toBeVisible();
    await rerender(<BarList data={data} limit={0} labels={labels} />);
    await expect.element(page.getByRole('button', { name: 'Show all 3 rows', exact: true })).toBeVisible();
  });

  it('has no button when everything fits', async () => {
    const { container } = await render(<BarList data={data} limit={3} />);
    expect(container.querySelector('button')).toBeNull();
  });

  it('makes a row with an address one link', async () => {
    await render(<BarList data={[{ name: 'Sale', value: 3, href: '#sale' }]} />);
    await expect.element(page.getByRole('link', { name: 'Sale' })).toHaveAttribute('href', '#sale');
    await userEvent.tab();
    await expect.element(page.getByRole('link', { name: 'Sale' })).toHaveFocus();
  });

  it('follows the link from anywhere on the row, the figure too', async () => {
    const { container } = await render(<BarList data={[{ name: 'Sale', value: 3, href: '#sale' }]} />);
    const figure = container.querySelector('[data-slot=bar-list-item]')!.lastElementChild!.getBoundingClientRect();
    const hit = document.elementFromPoint(figure.left + figure.width / 2, figure.top + figure.height / 2);
    expect(hit?.closest('a')?.getAttribute('href')).toBe('#sale');
  });

  it('ends the longest bar before its figure', async () => {
    const { container } = await render(<BarList data={data} />);
    const row = container.querySelector('[data-slot=bar-list-item]')!;
    const bar = row.querySelector('[data-slot=bar-list-bar]')!.getBoundingClientRect();
    expect(bar.right).toBeLessThanOrEqual(row.lastElementChild!.getBoundingClientRect().left);
  });

  it('says when there is nothing, and draws no bar for zero', async () => {
    const { container, rerender } = await render(<BarList data={[]} />);
    await expect.element(page.getByText('Nothing to rank yet')).toBeVisible();
    await rerender(<BarList data={[{ name: 'A', value: 0 }]} />);
    expect(shares(container)).toEqual(['0.000%']);
  });
});
