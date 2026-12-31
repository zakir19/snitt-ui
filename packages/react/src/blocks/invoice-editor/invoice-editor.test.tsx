import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import InvoiceEditor from './invoice-editor.tsx';

describeBlock('invoice-editor', InvoiceEditor);

const list = () => page.getByRole('list', { name: 'Invoice lines' });
const rows = (): number => list().element().querySelectorAll(':scope > li:not([data-ghost])').length;
const total = () => page.getByRole('region', { name: 'To pay' });

const choose = async (): Promise<void> => {
  await userEvent.click(page.getByRole('combobox', { name: 'Customer' }));
  await userEvent.click(page.getByRole('option', { name: 'Sigrid Holm', exact: false }));
};

const act = async (line: string, action: string): Promise<void> => {
  await userEvent.click(page.getByRole('button', { name: `Actions for ${line}` }));
  await userEvent.click(page.getByRole('menuitem', { name: action }));
};

describe('writing an invoice', () => {
  it('adds up lines and VAT', async () => {
    await render(<InvoiceEditor />);
    // 8 x 1996 + 8 x 520 + 3 x 320 = 21 088, and a quarter more with VAT.
    await expect.element(total()).toMatchTextContent('26,360.00');
    await userEvent.click(page.getByRole('button', { name: 'Add product' }));
    await userEvent.click(page.getByRole('menuitem', { name: 'Day pack', exact: false }));
    await expect.element(total()).toMatchTextContent('27,250.00');
  });

  it('removes a line, keeps focus on the page and can undo it', async () => {
    await render(<InvoiceEditor />);
    await act('Zip repair', 'Remove line');
    await expect.poll(rows).toBe(2);
    await expect.element(page.getByRole('button', { name: 'Add product' })).toHaveFocus();
    await userEvent.click(page.getByRole('button', { name: 'Undo' }));
    await expect.poll(rows).toBe(3);
  });

  it('puts the cursor in an empty line and will not send it without words', async () => {
    await render(<InvoiceEditor />);
    await choose();
    await userEvent.click(page.getByRole('button', { name: 'Add empty line' }));
    await expect.element(page.getByRole('textbox', { name: 'Description, line 4' })).toHaveFocus();
    await userEvent.click(page.getByRole('button', { name: 'Send invoice' }));
    await expect.element(page.getByText('Say what this line is for.')).toBeVisible();
  });

  it('will not send without a customer or without lines', async () => {
    await render(<InvoiceEditor />);
    await userEvent.click(page.getByRole('button', { name: 'Send invoice' }));
    await expect.element(page.getByText('Choose who the invoice is for.')).toBeVisible();
    await choose();
    await act('Fjäll shell jacket', 'Remove line');
    await act('Wool base layer', 'Remove line');
    await act('Zip repair', 'Remove line');
    await userEvent.click(page.getByRole('button', { name: 'Send invoice' }));
    await expect.element(page.getByText('Add at least one line', { exact: false })).toBeVisible();
  });

  it('moves a line with the keyboard menu', async () => {
    await render(<InvoiceEditor />);
    await act('Zip repair', 'Move to top');
    await expect.element(page.getByRole('textbox', { name: 'Description, line 1' })).toHaveValue('Zip repair');
  });

  it('shows the preview, then sends and locks', async () => {
    await render(<InvoiceEditor />);
    await choose();
    await userEvent.click(page.getByRole('button', { name: 'Preview' }));
    await expect.element(page.getByRole('dialog')).toMatchTextContent('Sigrid Holm');
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(page.getByRole('button', { name: 'Send invoice' }));
    await expect.element(page.getByText('Sent to sigrid@holm.example')).toBeVisible();
    await expect.element(page.getByRole('textbox', { name: 'Description, line 1' })).toBeDisabled();
    await expect.element(page.getByRole('button', { name: 'Edit and send again' })).toHaveFocus();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
  });
});
