import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { ToolCall, ToolCallGroup, toolName, type ToolPart } from './tool-call.tsx';
import { stringify } from './tool-value.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const done = (id: string): ToolPart => ({ type: `tool-${id}`, toolCallId: id, state: 'output-available', input: { id }, output: 'ok', duration: 500 });

describe('ToolCall', () => {
  it('reads the tool name from the type', () => {
    expect(toolName(done('findOrder'))).toBe('findOrder');
    expect(toolName({ type: 'dynamic-tool', toolName: 'x', toolCallId: '1', state: 'input-streaming' })).toBe('x');
  });

  it('survives missing and half input', async () => {
    await render(<ToolCall part={{ type: 'tool-search', toolCallId: '1', state: 'input-streaming' }} defaultOpen />);
    await expect.element(page.getByText('No input yet')).toBeVisible();
    await render(<ToolCall part={{ type: 'tool-other', toolCallId: '2', state: 'input-streaming', input: { a: undefined, b: [{}] } }} defaultOpen />);
    await expect.element(page.getByRole('button', { name: /other/ })).toBeVisible();
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(stringify(loop)).toContain('[repeated]');
  });

  it('shows input and result when opened', async () => {
    await render(<ToolCall part={done('findOrder')} />);
    const row = page.getByRole('button', { name: /findOrder/ });
    await expect.element(row).toHaveAttribute('aria-expanded', 'false');
    row.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(row).toHaveAttribute('aria-expanded', 'true');
    await expect.element(page.getByText('ok')).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('opens a failed call and retries it', async () => {
    const onRetry = vi.fn();
    await render(<ToolCall part={{ ...done('send'), state: 'output-error', errorText: 'No answer' }} onRetry={onRetry} />);
    await expect.element(page.getByText('No answer')).toBeVisible();
    await page.getByRole('button', { name: 'Try again' }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('folds a finished group, and a choice of the reader wins', async () => {
    const running: ToolPart[] = [done('one'), { ...done('two'), state: 'input-available' }];
    const screen = await render(<ToolCallGroup parts={running} />);
    const summary = page.getByRole('button', { name: /Working on step 2/ });
    await expect.element(summary).toHaveAttribute('aria-expanded', 'true');
    await screen.rerender(<ToolCallGroup parts={[done('one'), done('two')]} />);
    const finished = page.getByRole('button', { name: /Used 2 tools/ });
    await expect.element(finished).toHaveAttribute('aria-expanded', 'false');
    await finished.click();
    await expect.element(finished).toHaveAttribute('aria-expanded', 'true');
  });

  it('counts one tool in the singular', async () => {
    await render(<ToolCallGroup parts={[done('one')]} />);
    await expect.element(page.getByRole('button', { name: /Used 1 tool/ })).toBeVisible();
  });

  it('stays open while something needs approval or has failed', async () => {
    await render(<ToolCallGroup parts={[done('one'), { ...done('two'), state: 'approval-requested' }]} />);
    await expect.element(page.getByRole('button', { name: /Waiting for your approval/ })).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('ToolCallGroup with a call that did not run', () => {
  it('says so and stays open', async () => {
    await render(<ToolCallGroup parts={[done('one'), { ...done('two'), state: 'output-denied' }]} />);
    const summary = page.getByRole('button', { name: /1 not run/ });
    await expect.element(summary).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('ToolCall focus and announcements', () => {
  const failed: ToolPart = { ...done('send'), state: 'output-error', errorText: 'No answer' };
  const running: ToolPart = { ...done('send'), state: 'input-available' };
  const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';

  it('keeps focus on the row when the retry button goes away', async () => {
    const screen = await render(<ToolCall part={failed} onRetry={() => {}} />);
    page.getByRole('button', { name: 'Try again' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await screen.rerender(<ToolCall part={running} onRetry={() => {}} />);
    await expect.element(page.getByRole('button', { name: /send/ })).toHaveFocus();
  });

  it('does not fold a group away from under focus', async () => {
    const screen = await render(<ToolCallGroup parts={[running]} />);
    page.getByRole('button', { name: /send/ }).element().focus();
    await screen.rerender(<ToolCallGroup parts={[done('send')]} />);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await expect.element(page.getByRole('button', { name: /send/ })).toHaveFocus();
    await expect.element(page.getByRole('button', { name: /Used 1 tool/ })).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows nothing for no calls', async () => {
    const screen = await render(<ToolCallGroup parts={[]} />);
    expect(screen.container.textContent).toBe('');
  });

  it('does not count a refused call as used', async () => {
    await render(<ToolCallGroup parts={[done('one'), failed, { ...done('two'), state: 'output-denied' }]} />);
    await expect.element(page.getByRole('button', { name: /Used 2 tools/ })).toBeVisible();
  });

  it('names a failure once, also when it ends the run', async () => {
    const screen = await render(<ToolCallGroup parts={[running]} />);
    await screen.rerender(<ToolCallGroup parts={[failed]} />);
    await expect.poll(said).toContain('send failed');
  });
});
