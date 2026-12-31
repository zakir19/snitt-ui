import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import Analytics from './analytics.tsx';
import { reportFor } from './data.ts';

describeBlock('analytics', Analytics);

describe('the figures', () => {
  it('add up: shops and products to the total', () => {
    const report = reportFor({ start: '2026-05-13', end: '2026-06-09' }, 'previous');
    const shops = report.channels.reduce((sum, shop) => sum + shop.now, 0);
    const products = report.products.reduce((sum, row) => sum + row.sales, 0);
    expect(Math.abs(shops / report.now.sales - 1)).toBeLessThan(0.001);
    expect(Math.abs(products / report.now.sales - 1)).toBeLessThan(0.01);
  });

  it('draws long periods by whole weeks', () => {
    const report = reportFor({ start: '2025-06-11', end: '2026-06-09' }, 'year');
    expect(report.byWeek).toBe(true);
    expect(report.buckets).toHaveLength(52);
  });
});

describe('the sales report', () => {
  it('draws the figure that is pressed, also with the arrow keys', async () => {
    await render(<Analytics />);
    await userEvent.click(page.getByRole('tab', { name: /^Orders/ }));
    await expect.element(page.getByRole('heading', { name: 'Orders over time' })).toBeVisible();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('heading', { name: 'Average order over time' })).toBeVisible();
  });

  it('keeps the same chart from figure to figure, so that its line can travel', async () => {
    await render(<Analytics />);
    const chart = (): Element | null => document.querySelector('[role=tabpanel] [data-slot=graph]');
    const first = chart();
    const line = (): string | null | undefined => first?.querySelector('.recharts-line-curve')?.getAttribute('d');
    await expect.poll(line).toBeTruthy();
    const before = line();
    const seen = new Set<string>();
    const watch = new MutationObserver(() => seen.add(line() ?? ''));
    watch.observe(first!, { subtree: true, childList: true, attributes: true });
    await userEvent.click(page.getByRole('tab', { name: /^Orders/ }));
    await expect.element(page.getByRole('heading', { name: 'Orders over time' })).toBeVisible();
    expect(chart()).toBe(first);
    // Several shapes on the way from the old line to the new one.
    await expect.poll(() => [...seen].filter((shape) => shape !== before).length).toBeGreaterThan(3);
    watch.disconnect();
  });

  it('can stop comparing', async () => {
    await render(<Analytics />);
    await expect.element(page.getByText('than the period before', { exact: false })).toBeVisible();
    await userEvent.click(page.getByRole('radio', { name: 'Nothing' }));
    await expect.element(page.getByText('than the period before', { exact: false })).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Period before' })).not.toBeInTheDocument();
  });

  it('downloads what is on the page', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await render(<Analytics />);
    await userEvent.click(page.getByRole('button', { name: 'Export report' }));
    await expect.element(page.getByText('sales-2026-05-13-to-2026-06-09.csv')).toBeVisible();
    expect(click).toHaveBeenCalledOnce();
    click.mockRestore();
  });
});
