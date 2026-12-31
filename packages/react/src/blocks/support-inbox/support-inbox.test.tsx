import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import SupportInbox from './support-inbox.tsx';

describeBlock('support-inbox', SupportInbox);

const wide = async (): Promise<void> => {
  await page.viewport(1280, 860);
  await render(<SupportInbox />);
};
const press = (name: string) => userEvent.click(page.getByRole('button', { name, exact: true }));
const field = () => page.getByRole('textbox', { name: 'Your reply to Aksel Berg' });
const sent = () => page.getByRole('article', { name: 'Maja Lindqvist' });

describe('the support inbox', () => {
  it('sends the draft as it is, and leaves the cursor in the box', async () => {
    await wide();
    await press('Send reply');
    await expect.element(sent().nth(1)).toMatchTextContent(/free return label/);
    await expect.element(field()).toHaveFocus();
  });

  it('puts the draft in a field to edit, and can go back', async () => {
    await wide();
    await press('Edit');
    await expect.element(field()).toHaveFocus();
    expect((field().element() as HTMLTextAreaElement).value).toContain('Fjäll shell in large');
    await press('Back to the draft');
    await expect.element(page.getByRole('button', { name: 'Send reply' })).toHaveFocus();
  });

  it('sends your own words with the keyboard, and nothing when empty', async () => {
    await wide();
    await press('Write my own');
    await expect.element(page.getByRole('button', { name: 'Send reply' })).toBeDisabled();
    await userEvent.keyboard('On its way.{Control>}{Enter}{/Control}');
    await expect.element(sent().nth(1)).toMatchTextContent(/On its way\./);
    await expect.element(field()).toHaveValue('');
  });

  it('writes a draft when asked for one', async () => {
    await wide();
    await userEvent.click(page.getByRole('button', { name: /^Omar Nyström/ }));
    await press('Draft a reply');
    await expect.element(page.getByText('Reading order NC-4455')).toBeVisible();
    await expect.element(page.getByText('a single pole costs', { exact: false }).or(page.getByText('A single pole costs', { exact: false }))).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Send reply' })).toHaveFocus();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('takes a finished conversation off the queue and opens the next', async () => {
    await wide();
    await press('Mark done');
    await expect.element(page.getByRole('heading', { name: 'Where is our order of head torches?' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: /^Aksel Berg/ })).not.toBeInTheDocument();
    await press('Undo');
    await expect.element(page.getByRole('heading', { name: 'Jacket is too small across the shoulders' })).toBeVisible();
  });

  it('searches the queue and says so when nothing matches', async () => {
    await wide();
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search conversations' }), 'zzz');
    await expect.element(page.getByText('No conversation matches')).toBeVisible();
    await press('Show all');
    await expect.element(page.getByRole('button', { name: /^Elin Sjöberg/ })).toBeVisible();
  });

  it('folds the customer away and brings them back', async () => {
    await wide();
    const toggle = page.getByRole('button', { name: 'Customer details' });
    await userEvent.click(toggle);
    await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows one pane at a time on a phone, and focus goes along', async () => {
    await page.viewport(375, 812);
    await render(<SupportInbox />);
    await userEvent.click(page.getByRole('button', { name: /^Elin Sjöberg/ }));
    await expect.element(page.getByRole('heading', { name: 'Where is our order of head torches?' })).toHaveFocus();
    await press('Customer details');
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await press('Back to the queue');
    await expect.element(page.getByRole('button', { name: /^Elin Sjöberg/ })).toHaveFocus();
  });
});
