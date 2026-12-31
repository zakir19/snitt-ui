import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import Settings from './settings.tsx';

describeBlock('settings', Settings);

const bar = () => page.getByRole('region', { name: 'Unsaved changes' });
const name = () => page.getByRole('textbox', { name: 'Shop name' });

describe('saving settings', () => {
  it('raises the bar only while something differs from what is saved', async () => {
    await render(<Settings />);
    await expect.element(bar()).not.toBeInTheDocument();
    await userEvent.fill(name(), 'Nordlund');
    await expect.element(bar()).toBeVisible();
    await userEvent.fill(name(), 'Nordlund & Co');
    await expect.element(bar()).not.toBeInTheDocument();
  });

  it('saves, says so and lets the bar go', async () => {
    await render(<Settings />);
    await userEvent.fill(name(), 'Nordlund');
    await userEvent.click(page.getByRole('button', { name: 'Save changes' }));
    await expect.element(bar()).toMatchTextContent('Saved');
    await expect.element(bar(), { timeout: 4000 }).not.toBeInTheDocument();
    await expect.element(name()).toHaveValue('Nordlund');
  });

  it('puts the old values back on discard, also after a failed save', async () => {
    await render(<Settings />);
    const email = page.getByRole('textbox', { name: 'Support email' });
    await userEvent.fill(email, 'help');
    await userEvent.click(page.getByRole('button', { name: 'Save changes' }));
    await expect.element(page.getByText('Add the part after @', { exact: false })).toBeVisible();
    await expect.element(email).toHaveFocus();
    await userEvent.click(page.getByRole('button', { name: 'Discard' }));
    await expect.element(email).toHaveValue('help@nordlund.example');
    await expect.element(page.getByText('Add the part after @', { exact: false })).not.toBeInTheDocument();
    await expect.element(bar()).not.toBeInTheDocument();
  });

  it('saves with Enter from a field', async () => {
    await render(<Settings />);
    await userEvent.fill(name(), 'Nordlund');
    await userEvent.keyboard('{Enter}');
    await expect.element(bar()).toMatchTextContent('Saved');
  });
});

describe('the rest of the page', () => {
  it('saves a switch by itself, without raising the bar', async () => {
    await render(<Settings />);
    const returns = page.getByRole('switch', { name: 'Returns' });
    await userEvent.click(returns);
    await expect.element(returns).toBeChecked();
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect.element(bar()).not.toBeInTheDocument();
  });

  it('pauses the shop with two presses, and keeps focus on the way back', async () => {
    await render(<Settings />);
    (page.getByRole('button', { name: 'Hold to pause' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');
    const open = page.getByRole('button', { name: 'Open the shop' });
    await expect.element(open, { timeout: 4000 }).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Hold to pause' })).toHaveFocus();
  });
});
