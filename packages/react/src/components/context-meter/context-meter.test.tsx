import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { ContextMeter } from './context-meter.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('ContextMeter', () => {
  it('is named by its share and shows the breakdown, passing axe in both modes', async () => {
    await render(<ContextMeter used={50000} limit={100000} parts={[{ label: 'Messages', tokens: 30000 }]} />);
    const meter = page.getByRole('button', { name: 'Context 50% used' });
    meter.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('dialog', { name: 'Context' })).toBeVisible();
    await expect.element(page.getByText('50K of 100K tokens')).toBeVisible();
    await expect.element(page.getByText('Other')).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.element(meter).toHaveFocus();
  });

  it('counts one token and several', async () => {
    const screen = await render(<ContextMeter used={0} limit={1} />);
    await page.getByRole('button').click();
    await expect.element(page.getByText('0 of 1 token', { exact: true })).toBeVisible();
    await screen.rerender(<ContextMeter used={0} limit={2} />);
    await expect.element(page.getByText('0 of 2 tokens', { exact: true })).toBeVisible();
  });

  it('warns in words and copes with no limit or too much', async () => {
    const screen = await render(<ContextMeter used={90} limit={100} />);
    await expect.element(page.getByRole('button')).toHaveAttribute('data-level', 'warning');
    await page.getByRole('button').click();
    await expect.element(page.getByRole('dialog').getByText('Nearly full')).toBeVisible();
    await screen.rerender(<ContextMeter used={500} limit={100} />);
    await expect.element(page.getByRole('button', { name: 'Context 100% used' })).toBeInTheDocument();
    await screen.rerender(<ContextMeter used={500} limit={0} />);
    await expect.element(page.getByRole('button', { name: 'Context 0% used' })).toBeInTheDocument();
  });
});
