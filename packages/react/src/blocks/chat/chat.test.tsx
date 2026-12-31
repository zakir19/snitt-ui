import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Chat from './chat.tsx';
import { answer, play } from './script.ts';

describeBlock('chat', Chat);

const box = () => page.getByRole('textbox', { name: 'Message' });
const press = (name: string) => userEvent.click(page.getByRole('button', { name, exact: true }));
const slow = { timeout: 8000 };

describe('the shop assistant', () => {
  it('answers a suggestion and keeps the keyboard in the message box', async () => {
    await render(<Chat />);
    await press('Which orders are late?');
    await expect.element(box()).toHaveFocus();
    await expect.element(page.getByRole('cell', { name: 'NC-4798' }), slow).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Email the three customers' }), slow).toBeVisible();
  });

  it('sends nothing until it is approved, and says so when it is denied', async () => {
    await render(<Chat />);
    await userEvent.fill(box(), 'Email the customers');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Send emails' }), slow).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    await press('Deny');
    await press('Deny request');
    await expect.element(page.getByText('Nothing was sent.', { exact: false }), slow).toBeVisible();
  });

  it('stops a reply and can start it again', async () => {
    await render(<Chat />);
    await press('Which orders are late?');
    await press('Stop');
    await expect.element(page.getByText('Stopped before it was finished.')).toBeVisible();
    await press('Try again');
    await expect.element(page.getByRole('cell', { name: 'NC-4811' }), slow).toBeVisible();
  });

  it('shows where an answer came from', async () => {
    await render(<Chat />);
    await press('Can Aksel exchange a jacket?');
    await expect.element(page.getByRole('button', { name: '2 sources' }), slow).toBeVisible();
  });

  it('starts over', async () => {
    await render(<Chat />);
    await press('What should we reorder?');
    await press('New chat');
    await expect.element(page.getByRole('heading', { name: 'What do you need, Maja?' })).toBeVisible();
    await expect.element(box()).toHaveFocus();
  });
});

describe('the script', () => {
  it('waits at an approval and goes on either way', () => {
    const reply = answer('Email the customers', []);
    expect(play(reply, 10_000, undefined).phase).toBe('waiting');
    expect(play(reply, 10_000, true).phase).toBe('done');
    expect(play(reply, 10_000, false).phase).toBe('done');
  });
});
