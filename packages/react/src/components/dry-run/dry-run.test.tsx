import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { DryRun, type DryRunChange, type DryRunProps } from './dry-run.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const changes: DryRunChange[] = [
  { id: 'tarn', name: 'Tarn jacket', before: 2000, after: 1500 },
  { id: 'skog', name: 'Skog boots', before: 1000, after: 900 },
  { id: 'isen', name: 'Isen jacket', before: 4000, after: 400, flag: 'Far too low' },
];
const example = (props: Partial<DryRunProps> = {}) => <DryRun title="Sale" className="w-96" changes={changes} {...props} />;
const row = (name: string) => page.getByRole('checkbox', { name: new RegExp(name) });
const shown = (name: string): string =>
  [...document.querySelectorAll('[data-slot="dry-run-change"]')].find((item) => item.textContent?.includes(name))?.querySelector('[data-slot="number-ticker"] > .sr-only')?.textContent ?? '';

describe('DryRun', () => {
  it('puts what is flagged first, and says both values', async () => {
    await render(example());
    expect(document.querySelectorAll('[data-slot="dry-run-change"]')[0]?.textContent).toContain('Isen jacket');
    await expect.element(row('Tarn jacket from 2,000 to 1,500')).toBeChecked();
    expect(shown('Tarn')).toBe('1,500');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('can still be read under the pointer', async () => {
    await render(example());
    await userEvent.hover(row('Tarn jacket'));
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('switches between now and after with the arrow keys', async () => {
    await render(example());
    await userEvent.keyboard('{Tab}{ArrowLeft}');
    await expect.element(page.getByRole('radio', { name: 'Now' })).toBeChecked();
    expect(shown('Tarn')).toBe('2,000');
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => shown('Tarn')).toBe('1,500');
  });

  it('leaves out what is unticked, and gives the rest', async () => {
    const onApply = vi.fn();
    const onValueChange = vi.fn();
    await render(example({ onApply, onValueChange }));
    await row('Isen').click();
    expect(onValueChange).toHaveBeenCalledWith(['tarn', 'skog']);
    await expect.poll(() => shown('Isen')).toBe('4,000');
    await expect.element(row('Isen jacket.*Stays as it is')).not.toBeChecked();
    await page.getByRole('button', { name: 'Change 2 items' }).click();
    expect(onApply.mock.calls).toEqual([[['tarn', 'skog']]]);
    await expect.element(page.getByRole('group', { name: 'Sale' })).toHaveFocus();
    await expect.element(page.getByRole('group', { name: 'Sale' }).getByText('2 items changed. 1 left as it was')).toBeVisible();
    await expect.element(page.getByRole('checkbox').first()).not.toBeInTheDocument();
  });

  it('cannot run with nothing left', async () => {
    await render(example({ defaultValue: ['tarn'] }));
    await row('Tarn').click();
    await expect.element(page.getByRole('button', { name: 'Nothing to change' })).toBeDisabled();
  });

  it('waits for a promise, and keeps everything when it fails', async () => {
    let reject: (error: Error) => void = () => undefined;
    let resolve: () => void = () => undefined;
    const onApply = vi.fn(() => new Promise<void>((yes, no) => ([resolve, reject] = [yes, no])));
    await render(example({ onApply }));
    const button = page.getByRole('button', { name: /Change 3 items/ });
    await button.click();
    await expect.element(button).toHaveAttribute('aria-busy', 'true');
    await expect.element(row('Tarn')).toBeDisabled();
    reject(new Error('No answer'));
    await expect.element(page.getByRole('group', { name: 'Sale' }).getByText(/nothing was changed/)).toBeVisible();
    await button.click();
    resolve();
    await expect.element(page.getByRole('group', { name: 'Sale' }).getByText('3 items changed')).toBeVisible();
  });

  it('shows a few and then all, with the flagged ones always in sight', async () => {
    await render(example({ limit: 1 }));
    expect(document.querySelectorAll('[data-slot="dry-run-change"]')).toHaveLength(1);
    await expect.element(row('Isen')).toBeVisible();
    const more = page.getByRole('button', { name: 'Show all 3' });
    await expect.element(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    expect(document.querySelectorAll('[data-slot="dry-run-change"]')).toHaveLength(3);
    // What is not on screen counts as well.
    await expect.element(page.getByRole('button', { name: 'Change 3 items' })).toBeVisible();
  });

  it('is a receipt in a saved conversation, and follows a controlling parent', async () => {
    await render(example({ defaultApplied: true, value: ['tarn'] }));
    await expect.element(page.getByText('1 item changed. 2 left as they were')).toBeVisible();
  });

  it('shows words as they are', async () => {
    await render(example({ changes: [{ id: 'a', name: 'Order 1', before: 'Waiting', after: 'Sent' }] }));
    await expect.element(row('Order 1 from Waiting to Sent')).toBeChecked();
  });
});
