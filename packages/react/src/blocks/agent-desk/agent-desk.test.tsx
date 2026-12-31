import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import AgentDesk from './agent-desk.tsx';

describeBlock('agent-desk', AgentDesk);

const done = (): string[] => [...document.querySelectorAll('[data-slot="undo-trail-entry"]:not([data-ghost]) .snitt-strike')].map((node) => node.textContent ?? '');
const press = (name: string) => page.getByRole('button', { name, exact: true }).click();

describe('the agent desk', () => {
  it('puts what you approve on the list, and takes it off with the answer', async () => {
    await render(<AgentDesk />);
    await press('Approve');
    await expect.poll(() => done()[0]).toBe('Refunded 1 295 kr to Maja Lindqvist');
    await press('Take back the last answer');
    await expect.poll(() => done()[0]).toBe('Published the rain guide');
    await expect.element(page.getByRole('group', { name: 'Refund 1 295 kr to Maja Lindqvist', exact: true })).toBeVisible();
  });

  it('no longer asks about what an agent may do alone, and does it', async () => {
    await render(<AgentDesk />);
    document.querySelector<HTMLElement>('[data-slot="autonomy-cut"]')!.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => done().slice(0, 2)).toEqual(['Answered Noor Haddad about sizes', 'Told Jonas Ek that his order is late']);
    await expect.poll(() => document.querySelector('[data-slot="decision-deck-status"]')?.textContent).toContain('3');
  });

  it('takes back what was done, and what was built on it', async () => {
    await render(<AgentDesk />);
    await page.getByRole('button', { name: /^Take back 2/ }).click();
    await expect.poll(() => document.querySelectorAll('[data-slot="undo-trail-entry"][data-undone]').length).toBe(2);
  });
});
