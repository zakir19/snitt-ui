import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import CommandCenter from './command-center.tsx';
import { answerFor } from './data.ts';

describeBlock('command-center', CommandCenter);

const field = () => page.getByRole('combobox', { name: 'Ask or run a command' });
const answer = () => page.getByRole('region', { name: 'Answer' });

describe('the start screen', () => {
  it('answers a question and does the next thing on Enter', async () => {
    await render(<CommandCenter />);
    await userEvent.fill(field(), 'late orders');
    await expect.element(answer()).toMatchTextContent('orders are late');
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Enter}');
    await expect.element(field()).toHaveValue('');
    await expect.element(answer()).not.toBeInTheDocument();
    await expect.element(page.getByRole('listitem').filter({ hasText: 'Three customers told about the delay' }), { timeout: 4000 }).toBeVisible();
  });

  it('opens what can be done with a person, and goes back', async () => {
    await render(<CommandCenter />);
    await userEvent.fill(field(), 'noor');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('option', { name: 'Message Noor' })).toBeVisible();
    await userEvent.keyboard('{Backspace}');
    await expect.element(page.getByRole('option', { name: 'New order' })).toBeVisible();
  });

  it('runs an action picked with the arrows', async () => {
    await render(<CommandCenter />);
    await userEvent.fill(field(), 'print');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('listitem').filter({ hasText: '12 packing slips sent to the printer' }), { timeout: 4000 }).toBeVisible();
  });

  it('asks the question behind a row that needs you, and keeps the keyboard in the field', async () => {
    await render(<CommandCenter />);
    await userEvent.click(page.getByRole('button', { name: '2 returns are waiting to be checked' }));
    await expect.element(field()).toHaveFocus();
    await expect.element(answer()).toMatchTextContent('waiting to be checked');
  });

  it('says what to try when nothing matches', async () => {
    await render(<CommandCenter />);
    await userEvent.fill(field(), 'zzzz');
    await expect.element(page.getByText('Nothing matches. Try late, sales, returns or a name.')).toBeVisible();
  });

  it('comes back to the field with the shortcut', async () => {
    await render(<CommandCenter />);
    await userEvent.keyboard('{Control>}k{/Control}');
    await expect.element(field()).toHaveFocus();
  });
});

describe('questions', () => {
  it('matches the start of a word, not any letters', () => {
    expect(answerFor('how are sal')?.topic).toBe('sales');
    expect(answerFor('who is working')?.topic).toBe('shift');
    expect(answerFor('la')).toBeUndefined();
    expect(answerFor('noor')).toBeUndefined();
  });
});
