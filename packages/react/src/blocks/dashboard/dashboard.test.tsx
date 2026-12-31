import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Dashboard from './dashboard.tsx';

describeBlock('dashboard', Dashboard);

const row = (name: string) => page.getByRole('button', { name, exact: false });

describe('the dashboard', () => {
  it('changes the figure and the graph with the period', async () => {
    await render(<Dashboard />);
    await userEvent.click(page.getByRole('radio', { name: '12 weeks' }));
    await expect.element(page.getByRole('heading', { name: 'Sales, last 12 weeks' })).toBeVisible();
  });

  it('opens the next order with the cursor on its first line', async () => {
    await page.viewport(1280, 860);
    await render(<Dashboard />);
    await userEvent.click(page.getByRole('button', { name: 'Pack next order' }));
    await expect.element(page.getByRole('checkbox', { name: /Fjäll shell jacket/ })).toHaveFocus();
  });

  it('says what is not ticked, then packs the order and can undo it', async () => {
    await page.viewport(1280, 860);
    await render(<Dashboard />);
    await userEvent.click(page.getByRole('button', { name: 'Pack next order' }));
    await userEvent.click(page.getByRole('button', { name: 'Mark as packed' }));
    await expect.element(page.getByText('Tick Fjäll shell jacket and Lin wool base layer first.')).toBeVisible();
    for (const mode of ['dark', 'light']) {
      document.documentElement.className = mode;
      await settled();
      expect((await findViolations()).join('\n')).toBe('');
    }

    await userEvent.click(page.getByRole('checkbox', { name: /Fjäll shell jacket/ }));
    await userEvent.click(page.getByRole('checkbox', { name: /Lin wool base layer/ }));
    await userEvent.click(page.getByRole('button', { name: 'Mark as packed' }));
    await expect.element(page.getByText('3 orders to pack', { exact: false })).toBeVisible();
    await expect.element(page.getByText('You packed order 1042 for Maja Lindqvist')).toBeVisible();
    await expect.element(row('1041 Aksel Berg')).toHaveFocus();

    await userEvent.click(page.getByRole('button', { name: 'Undo' }));
    await expect.element(page.getByText('4 orders to pack', { exact: false })).toBeVisible();
    await expect.element(row('1042 Maja Lindqvist')).toHaveFocus();
  });

  it('keeps the reorder button in place once it is done', async () => {
    await render(<Dashboard />);
    await userEvent.click(page.getByRole('button', { name: 'Order 40 more of Fjäll shell jacket, M' }));
    await expect.element(page.getByRole('button', { name: 'Ordered Fjäll shell jacket, M' })).toHaveFocus();
    await expect.element(page.getByText('You ordered 40 more of Fjäll shell jacket, M')).toBeVisible();
  });
});
