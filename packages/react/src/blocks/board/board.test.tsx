import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Board from './board.tsx';

describeBlock('board', Board);

const cards = (column: string): number =>
  document.querySelectorAll(`[data-slot="kanban-cards"][aria-label="${column}"] > [data-slot="kanban-card"]:not([data-ghost])`).length;

describe('the repair board', () => {
  it('shows one person their repairs, and brings the rest back', async () => {
    await render(<Board />);
    await userEvent.click(page.getByRole('button', { name: 'Aksel Berg' }));
    await expect.poll(() => cards('Received')).toBe(0);
    expect(cards('Waiting for parts')).toBe(1);
    await userEvent.click(page.getByRole('button', { name: 'Clear filters' }));
    await expect.poll(() => cards('Received')).toBe(3);
  });

  it('says so when nothing matches', async () => {
    await render(<Board />);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search repairs' }), 'kayak');
    await expect.element(page.getByRole('heading', { name: 'No repairs match' })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Show all repairs' }));
    await expect.poll(() => cards('Received')).toBe(3);
  });

  it('opens a card, moves it to another stage and gives focus back to it', async () => {
    await render(<Board />);
    await userEvent.click(page.getByText('Replace the zip', { exact: true }));
    await expect.element(page.getByRole('dialog', { name: 'Replace the zip' })).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.click(page.getByRole('combobox', { name: 'Stage' }));
    await userEvent.click(page.getByRole('option', { name: 'On the bench' }));
    await userEvent.click(page.getByRole('button', { name: 'Save repair' }));
    await expect.poll(() => cards('On the bench')).toBe(4);
    await expect.poll(() => document.activeElement?.getAttribute('data-sortable-item')).toBe('r-214');
  });

  it('opens a repair from the menu, for the keyboard', async () => {
    await render(<Board />);
    await userEvent.click(page.getByRole('button', { name: 'Actions for Resole both boots, Berg hiking boots' }));
    await userEvent.click(page.getByRole('menuitem', { name: 'Open repair' }));
    await expect.element(page.getByRole('dialog', { name: 'Resole both boots' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('takes a new repair, and says what is missing first', async () => {
    await render(<Board />);
    await userEvent.click(page.getByRole('button', { name: 'New repair' }));
    await userEvent.click(page.getByRole('button', { name: 'Add repair' }));
    await expect.element(page.getByText('Say what is broken, in a few words.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'What needs fixing' }), 'Sew on a badge');
    await userEvent.fill(page.getByRole('textbox', { name: 'Item' }), 'Vind fleece vest');
    await userEvent.fill(page.getByRole('textbox', { name: 'Customer' }), 'Eva Nord');
    await userEvent.click(page.getByRole('button', { name: 'Add repair' }));
    await expect.poll(() => cards('Received')).toBe(4);
  });
});
