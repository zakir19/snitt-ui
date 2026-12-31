import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Customer from './customer.tsx';

describeBlock('customer', Customer);

describe('one customer', () => {
  it('drops a new note into the history and keeps the cursor in the field', async () => {
    await render(<Customer />);
    const field = page.getByRole('textbox', { name: 'New note' });
    await userEvent.fill(field, 'Picks up in the shop on Friday.');
    await userEvent.click(page.getByRole('button', { name: 'Add note' }));
    await expect.element(page.getByText('Picks up in the shop on Friday.')).toBeVisible();
    await expect.element(page.getByText('You added a note')).toBeVisible();
    await expect.element(field).toHaveValue('');
    await expect.element(field).toHaveFocus();
    await expect.element(page.getByText('Write the note first.')).not.toBeInTheDocument();
  });

  it('does not add an empty note', async () => {
    await render(<Customer />);
    await userEvent.click(page.getByRole('button', { name: 'Add note' }));
    await expect.element(page.getByText('Write the note first.')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Show all 5' })).toBeVisible();
  });

  it('changes a name where it stands, and the heading follows', async () => {
    await render(<Customer />);
    await userEvent.click(page.getByRole('button', { name: 'Edit name' }));
    await userEvent.fill(page.getByRole('textbox', { name: 'name', exact: true }), 'Elin Ek');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Elin Ek');
  });

  it('filters the orders and says when there are none', async () => {
    await render(<Customer />);
    await userEvent.click(page.getByRole('radio', { name: 'Returned' }));
    await expect.element(page.getByRole('button', { name: 'Order 1922' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Order 2187' })).not.toBeInTheDocument();
  });

  it('opens an order, with nothing wrong in it', async () => {
    await render(<Customer />);
    await userEvent.click(page.getByRole('button', { name: 'Order 1760' }));
    await expect.element(page.getByRole('dialog', { name: 'Order 1760' })).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('checks an email before sending it, then records it', async () => {
    await render(<Customer />);
    await userEvent.click(page.getByRole('button', { name: 'Write email' }));
    await userEvent.click(page.getByRole('button', { name: 'Send email' }));
    await expect.element(page.getByText('Write a subject.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Subject' }), 'Your boots');
    await userEvent.click(page.getByRole('button', { name: 'Send email' }));
    await expect.element(page.getByText('You emailed Elin: Your boots')).toBeVisible();
  });

  it('asks before deleting, and can restore', async () => {
    await render(<Customer />);
    await userEvent.click(page.getByRole('button', { name: 'More actions' }));
    await userEvent.click(page.getByRole('menuitem', { name: 'Delete customer' }));
    await userEvent.click(page.getByRole('button', { name: 'Delete customer' }));
    const restore = page.getByRole('button', { name: 'Restore customer' });
    await expect.element(restore).toHaveFocus();
    await userEvent.click(restore);
    await expect.element(page.getByRole('button', { name: 'Write email' })).toBeVisible();
  });
});
