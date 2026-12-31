import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Plan, type PlanStep } from './plan.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const steps: PlanStep[] = [
  { id: 'a', title: 'Count stock', status: 'done' },
  { id: 'b', title: 'Order more', status: 'running' },
  { id: 'c', title: 'Tell Jonas', status: 'skipped' },
];

describe('Plan', () => {
  it('counts finished steps, leaves skipped ones out and marks the current one', async () => {
    await render(<Plan title="Restock" steps={steps} />);
    await expect.element(page.getByRole('button', { name: /Restock/ })).toMatchTextContent('1 of 2 done');
    await expect.element(page.getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'step');
    await expect.element(page.getByRole('listitem').nth(0)).toMatchTextContent('Done');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('says that a step is waiting for a person', async () => {
    await render(<Plan title="Restock" steps={[{ id: 'a', title: 'Approve the order', status: 'waiting' }]} />);
    const step = page.getByRole('listitem');
    await expect.element(step).toHaveAttribute('aria-current', 'step');
    await expect.element(step).toMatchTextContent('Waiting for you');
  });

  it('closes and opens from the keyboard', async () => {
    await render(<Plan title="Restock" steps={steps} />);
    const header = page.getByRole('button', { name: /Restock/ });
    header.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(header).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard(' ');
    await expect.element(header).toHaveAttribute('aria-expanded', 'true');
  });

  it('works with no steps and many steps', async () => {
    const screen = await render(<Plan title="Empty" steps={[]} />);
    await expect.element(page.getByRole('button', { name: /0 of 0/ })).toBeVisible();
    await screen.rerender(
      <Plan title="Long" steps={Array.from({ length: 80 }, (_, index) => ({ id: String(index), title: `Step ${index}`, status: 'pending' as const }))} />,
    );
    await expect.element(page.getByRole('button', { name: /0 of 80/ })).toBeVisible();
  });
});

describe('Plan announcements and shape', () => {
  const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';
  const one = (status: PlanStep['status']): PlanStep[] => [{ id: 'a', title: 'Order', status }];

  it('says when a step stops to wait, and when it fails', async () => {
    const screen = await render(<Plan title="Restock" steps={one('running')} />);
    await screen.rerender(<Plan title="Restock" steps={one('waiting')} />);
    await expect.poll(said).toContain('Waiting for you');
    await screen.rerender(<Plan title="Restock" steps={one('failed')} />);
    await expect.poll(said).toContain('Step 1 of 1 failed');
  });

  it('rounds the neighbours of a loose step where they face it', async () => {
    await render(<Plan title="Restock" steps={[{ id: 'z', title: 'Count', status: 'done' }, { id: 'a', title: 'Order', status: 'running' }, { id: 'b', title: 'Tell', status: 'pending' }]} />);
    const [before, loose, after] = [...document.querySelectorAll<HTMLElement>('[data-slot=plan-step]')];
    await expect.poll(() => getComputedStyle(before!).borderEndStartRadius).toBe(getComputedStyle(loose!).borderEndStartRadius);
    await expect.poll(() => getComputedStyle(after!).borderStartStartRadius).toBe(getComputedStyle(loose!).borderStartStartRadius);
  });
});
