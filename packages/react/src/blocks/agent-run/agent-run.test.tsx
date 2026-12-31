import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import AgentRun from './agent-run.tsx';
import { advance, fresh, outcome, type Run } from './run.ts';

describeBlock('agent-run', AgentRun);

const press = (name: string) => userEvent.click(page.getByRole('button', { name, exact: true }));
const slow = { timeout: 15_000 };
const accept = () => expect.element(page.getByRole('button', { name: 'Accept all' }), slow).toBeVisible();

/** A whole run takes longer than one test is normally given. */
describe('the agent run', { timeout: 45_000 }, () => {
  it('waits for a review and an approval before it publishes', async () => {
    await render(<AgentRun />);
    await press('Start run');
    await accept();
    expect((await findViolations()).join('\n')).toBe('');
    await press('Accept all');
    await expect.element(page.getByRole('button', { name: 'Publish', exact: true }), slow).toBeVisible();
    await press('Publish');
    await expect.element(page.getByRole('heading', { name: 'Published' }), slow).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Run again' })).toBeVisible();
  });

  it('publishes nothing when both changes are rejected', async () => {
    await render(<AgentRun />);
    await press('Start run');
    await accept();
    await press('Reject all');
    await expect.element(page.getByRole('heading', { name: 'Nothing changed' }), slow).toBeVisible();
  });

  it('stops and goes on again', async () => {
    await render(<AgentRun />);
    await press('Start run');
    await press('Stop');
    await expect.element(page.getByText('Stopped here')).toBeVisible();
    await press('Resume');
    await accept();
  });
});

describe('the script', () => {
  /** Goes on until the run waits for a person. */
  const settle = (run: Run): Run => Array.from({ length: 400 }).reduce<Run>((now) => advance(now), run);

  it('stops at the tests when only half of the change is accepted', () => {
    const run = settle({ ...settle(fresh), decisions: { h1: 'accepted', h2: 'rejected' } });
    expect(outcome(run)).toBe('failed');
    expect(run.stage).toBe(5);
  });
});
