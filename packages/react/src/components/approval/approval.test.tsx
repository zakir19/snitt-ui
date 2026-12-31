import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Approval, ApprovalActions, ApprovalDetails, type ApprovalProps } from './approval.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: Partial<ApprovalProps>) {
  return (
    <Approval title="Send the email" {...props}>
      <ApprovalDetails values={{ To: 'jonas@nordlund.example' }} />
      <ApprovalActions allowAlways />
    </Approval>
  );
}

const button = (name: string) => page.getByRole('button', { name, exact: true });

describe('Approval', () => {
  it('starts with focus nowhere and reports one decision', async () => {
    const onDecision = vi.fn();
    await render(<Example onDecision={onDecision} />);
    expect(document.activeElement).toBe(document.body);
    await page.getByRole('checkbox', { name: 'Always allow this' }).click();
    await button('Approve').click();
    expect(onDecision.mock.calls).toEqual([[{ approved: true, always: true }]]);
    await expect.element(page.getByRole('group', { name: /allowed from now on/ })).toHaveFocus();
    await expect.element(button('Approve')).not.toBeInTheDocument();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('asks why before denying, and Escape goes back', async () => {
    const onDecision = vi.fn();
    await render(<Example onDecision={onDecision} />);
    await button('Deny').click();
    const reason = page.getByRole('textbox');
    await expect.element(reason).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(button('Deny')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.fill(page.getByRole('textbox'), 'Wrong person');
    await userEvent.keyboard('{Enter}');
    expect(onDecision.mock.calls).toEqual([[{ approved: false, reason: 'Wrong person' }]]);
    await expect.element(page.getByText(': Wrong person')).toBeVisible();
  });

  it('wants a destructive action held or pressed twice', async () => {
    const onDecision = vi.fn();
    await render(<Example destructive onDecision={onDecision} />);
    const hold = page.getByRole('button', { name: /Hold to approve/ });
    await hold.click();
    expect(onDecision).not.toHaveBeenCalled();
    await page.getByRole('button', { name: /Press again/ }).click();
    expect(onDecision).toHaveBeenCalledWith({ approved: true });
  });

  it('leaves the decision to a controlling parent', async () => {
    const onDecision = vi.fn();
    await render(<Example decision={null} onDecision={onDecision} />);
    await button('Approve').click();
    await expect.element(button('Approve')).toBeVisible();
    expect(onDecision).toHaveBeenCalledOnce();
  });
});

describe('Approval, more', () => {
  it('keeps its name when the title is more than a string', async () => {
    await render(<Approval title={<span>Refund the order</span>} />);
    await expect.element(page.getByRole('group', { name: /Refund the order/ })).toBeInTheDocument();
  });

  it('still takes focus when you pass your own ref', async () => {
    const ref = vi.fn();
    await render(<Example ref={ref} />);
    await button('Approve').click();
    expect(ref).toHaveBeenCalled();
    await expect.element(page.getByRole('group', { name: /Approved/ })).toHaveFocus();
  });

  it('gives the hold button back when a parent does not accept the answer', async () => {
    await render(<Example destructive decision={null} />);
    await page.getByRole('button', { name: /Hold to approve/ }).click();
    await page.getByRole('button', { name: /Press again/ }).click();
    await expect.element(page.getByRole('button', { name: /Hold to approve/ }), { timeout: 4000 }).toBeInTheDocument();
  });
});
