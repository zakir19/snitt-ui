import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { PaginationBar } from './pagination.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const button = (name: string) => page.getByRole('button', { name, exact: true });
const current = () => document.querySelector('[aria-current=page]')?.getAttribute('aria-label');
/** The text of each cell, without the copies still rolling away. */
const cells = () =>
  [...document.querySelectorAll('[data-slot=pagination-item]')].slice(1, -2).map((item) => {
    const number = item.querySelector('[data-slot=swap] > :not([data-ghost])');
    return number ? number.textContent : '…';
  });

describe('PaginationBar', () => {
  it('always shows the same number of cells', async () => {
    const { rerender } = await render(<PaginationBar page={1} pageCount={20} />);
    expect(cells()).toEqual(['1', '2', '3', '4', '5', '…', '20']);
    await rerender(<PaginationBar page={10} pageCount={20} />);
    await settled();
    expect(cells()).toEqual(['1', '…', '9', '10', '11', '…', '20']);
    await rerender(<PaginationBar page={20} pageCount={20} />);
    await settled();
    expect(cells()).toEqual(['1', '…', '16', '17', '18', '19', '20']);
  });

  it('goes to pages, keeps focus on the current number and announces it', async () => {
    const onPageChange = vi.fn();
    await render(<PaginationBar defaultPage={4} pageCount={20} onPageChange={onPageChange} />);
    await button('Page 5').click();
    expect(current()).toBe('Page 5');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Page 5');
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent).toBe('Page 5 of 20');
    expect(onPageChange.mock.calls).toEqual([[5]]);
  });

  it('keeps focus on an arrow that has nowhere left to go', async () => {
    const onPageChange = vi.fn();
    await render(<PaginationBar defaultPage={2} pageCount={3} onPageChange={onPageChange} />);
    await button('Previous page').click();
    await expect.element(button('Previous page')).toHaveAttribute('aria-disabled', 'true');
    await expect.element(button('Previous page')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onPageChange.mock.calls).toEqual([[1]]);
  });

  it('follows a controlled page', async () => {
    const { rerender } = await render(<PaginationBar page={1} pageCount={5} />);
    await button('Page 3').click();
    expect(current()).toBe('Page 1');
    await rerender(<PaginationBar page={3} pageCount={5} />);
    expect(current()).toBe('Page 3');
  });

  it('renders links, and stays on the page when you handle the change', async () => {
    const onPageChange = vi.fn();
    await render(<PaginationBar defaultPage={1} pageCount={5} getHref={(n) => `#p${n}`} onPageChange={onPageChange} />);
    const third = page.getByRole('link', { name: 'Page 3' });
    await expect.element(third).toHaveAttribute('href', '#p3');
    await third.click();
    expect(onPageChange.mock.calls).toEqual([[3]]);
    expect(location.hash).toBe('');
    await expect.element(page.getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '#p2');
  });

  it('says “Page 3 of 12” in a narrow space', async () => {
    await render(
      <div style={{ width: 280 }}>
        <PaginationBar defaultPage={3} pageCount={12} />
      </div>,
    );
    expect(page.getByRole('button', { name: 'Page 3', exact: true }).elements()).toHaveLength(0);
    await expect.element(button('Next page')).toBeVisible();
    expect(document.querySelector('[data-slot=pagination-content]')?.textContent).toContain('of');
  });

  it('copes with a single page', async () => {
    await render(<PaginationBar pageCount={0} />);
    expect(current()).toBe('Page 1');
    await expect.element(button('Next page')).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps focus on a link arrow when it runs out of pages', async () => {
    await render(<PaginationBar defaultPage={2} pageCount={3} getHref={(n) => `#p${n}`} onPageChange={() => {}} />);
    await page.getByRole('link', { name: 'Previous page' }).click();
    const previous = page.getByRole('link', { name: 'Previous page' });
    await expect.element(previous).toHaveAttribute('aria-disabled', 'true');
    await settled();
    await expect.element(previous).toHaveFocus();
  });

  it('follows a page that arrives late with focus', async () => {
    const view = (value: number, busy: boolean) => <PaginationBar page={value} pageCount={20} data-busy={busy} />;
    const { rerender } = await render(view(4, false));
    await button('Page 20').click();
    await rerender(view(4, true));
    await rerender(view(20, false));
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Page 20');
  });

  it('still follows the page when you hold a ref to it', async () => {
    const ref = createRef<HTMLElement>();
    await render(<PaginationBar ref={ref} defaultPage={4} pageCount={20} />);
    expect(ref.current?.tagName).toBe('NAV');
    await button('Page 5').click();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Page 5');
  });

  it('keeps “Page 3 of 12” in its own order on a right to left page', async () => {
    await render(
      <div dir="rtl" style={{ width: 280 }}>
        <PaginationBar defaultPage={3} pageCount={12} />
      </div>,
    );
    const [first, last] = document.querySelectorAll('[data-slot=number-ticker]');
    expect(first!.getBoundingClientRect().left).toBeLessThan(last!.getBoundingClientRect().left);
  });
});
