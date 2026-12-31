import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Pricing from './pricing.tsx';

describeBlock('pricing', Pricing);

describe('choosing a plan', () => {
  it('changes the prices and the summary with the billing period', async () => {
    await render(<Pricing />);
    await expect.element(page.getByRole('status').filter({ hasText: 'kr a' })).toMatchTextContent('59 kr a month');
    await userEvent.click(page.getByRole('radio', { name: 'Yearly' }));
    await expect.element(page.getByRole('status').filter({ hasText: 'kr a' })).toMatchTextContent('590 kr a year');
    await expect.element(page.getByRole('status').filter({ hasText: 'kr a' })).toMatchTextContent('You save 118 kr.');
  });

  it('moves the choice with the arrow keys', async () => {
    await render(<Pricing />);
    const season = page.getByRole('radio', { name: /^Season/ });
    (season.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('radio', { name: /^Household/ })).toBeChecked();
    await expect.element(page.getByRole('button', { name: 'Choose Household' })).toBeVisible();
  });

  it('asks for an address, then says which plan you are on', async () => {
    await render(<Pricing />);
    await userEvent.click(page.getByRole('button', { name: 'Choose Season' }));
    await expect.element(page.getByRole('dialog', { name: 'Start Season' })).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.click(page.getByRole('button', { name: 'Start Season' }));
    await expect.element(page.getByText('Write your name', { exact: false })).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Name' }), 'Maja Lindqvist');
    await userEvent.fill(page.getByRole('textbox', { name: 'Email' }), 'maja@nordlund.example');
    await userEvent.click(page.getByRole('button', { name: 'Start Season' }));
    await expect.element(page.getByRole('button', { name: 'You are on Season' })).toHaveFocus();
    await expect.element(page.getByText('Your plan', { exact: true })).toBeVisible();
  });
});
