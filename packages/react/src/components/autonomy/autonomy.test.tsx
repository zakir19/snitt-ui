import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Autonomy, type AutonomyProps, type AutonomyValue } from './autonomy.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const actions = [
  { id: 'read', title: 'Read orders' },
  { id: 'draft', title: 'Draft replies' },
  { id: 'send', title: 'Send emails' },
  { id: 'refund', title: 'Refund orders' },
  { id: 'delete', title: 'Delete customers' },
];
const start: AutonomyValue = { alone: ['read', 'draft'], ask: ['send', 'refund'], never: ['delete'] };

const example = (props: Partial<AutonomyProps> = {}) => <Autonomy aria-label="Agent" actions={actions} defaultValue={start} {...props} />;
const cut = (name = 'Cut between “Does alone” and “Asks first”') => page.getByRole('separator', { name });
const rows = (name: string): (string | undefined)[] =>
  [...document.querySelectorAll(`ul[aria-label="${name}"] > [data-level]`)].map((row) => (row as HTMLElement).dataset.flip);

function pointer(bar: HTMLElement, type: string, y: number): void {
  bar.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, buttons: 1, clientX: 40, clientY: y }));
}

/** Holds the first cut and gives back a way to pull it to a distance from where it began. */
function hold(): { bar: HTMLElement; pull: (distance: number) => void; drop: () => void } {
  const bar = document.querySelector<HTMLElement>('[data-slot="autonomy-cut"]')!;
  vi.spyOn(bar, 'setPointerCapture').mockImplementation(() => undefined);
  const { top, height } = bar.getBoundingClientRect();
  const from = top + height / 2;
  pointer(bar, 'pointerdown', from);
  return { bar, pull: (distance) => pointer(bar, 'pointermove', from + distance), drop: () => pointer(bar, 'lostpointercapture', from) };
}

describe('Autonomy', () => {
  it('moves a cut past one action with the arrow keys, and says what moved', async () => {
    const onValueCommit = vi.fn();
    await render(example({ onValueCommit }));
    await expect.element(cut()).toHaveAttribute('aria-valuenow', '2');
    await expect.element(cut()).toHaveAttribute('aria-valuetext', '2 actions above');
    await userEvent.keyboard('{Tab}{Tab}{Tab}{ArrowDown}');
    await expect.element(cut()).toHaveFocus();
    expect(rows('Does alone')).toEqual(['read', 'draft', 'send']);
    await expect.element(page.getByText('Send emails: Does alone', { exact: true })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(rows('Asks first')).toEqual(['draft', 'send', 'refund']);
    expect(onValueCommit).toHaveBeenCalledTimes(3);
  });

  it('goes all the way with Home and End, and leaves a place that says nothing is there', async () => {
    await render(example());
    document.querySelector<HTMLElement>('[data-slot="autonomy-cut"]')!.focus();
    await userEvent.keyboard('{Home}');
    expect(rows('Does alone')).toEqual([]);
    await expect.element(page.getByText('Nothing', { exact: true })).toBeVisible();
    await userEvent.keyboard('{End}');
    expect(rows('Does alone')).toEqual(['read', 'draft', 'send', 'refund']);
    // The other cut is another decision.
    expect(rows('Never does')).toEqual(['delete']);
  });

  it('follows a finger past several actions and commits once', async () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    await render(example({ onValueChange, onValueCommit }));
    const { bar, pull, drop } = hold();
    pull(30);
    expect(rows('Does alone')).toEqual(['read', 'draft', 'send']);
    pull(90);
    expect(rows('Does alone')).toEqual(['read', 'draft', 'send', 'refund']);
    pull(-10);
    expect(rows('Does alone')).toEqual(['read', 'draft']);
    expect(onValueCommit).not.toHaveBeenCalled();
    drop();
    expect(bar.style.translate).toBe('');
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledTimes(4);
  });

  it('gives way less and less once there is nothing left to pass', async () => {
    await render(example({ defaultValue: { alone: ['read'], ask: [], never: ['draft', 'send', 'refund', 'delete'] } }));
    const { bar, pull, drop } = hold();
    pull(400);
    expect(Number.parseFloat(bar.style.translate.split(' ')[1]!)).toBeLessThan(60);
    drop();
  });

  it('stops at an action that is fixed, which has no menu', async () => {
    await render(example({ actions: actions.map((action) => ({ ...action, fixed: action.id === 'send' })) }));
    document.querySelector<HTMLElement>('[data-slot="autonomy-cut"]')!.focus();
    await userEvent.keyboard('{End}');
    expect(rows('Does alone')).toEqual(['read', 'draft']);
    await expect.element(page.getByRole('button', { name: 'Change “Send emails”' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('img', { name: 'Fixed' })).toBeVisible();
  });

  it('moves one action from its menu, and focus comes back to it', async () => {
    const onValueCommit = vi.fn();
    await render(example({ onValueCommit }));
    await page.getByRole('button', { name: 'Change “Refund orders”' }).click();
    await expect.element(page.getByRole('menuitemradio', { name: 'Asks first' })).toHaveAttribute('aria-checked', 'true');
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('menuitemradio', { name: 'Never does' }).click();
    await expect.poll(() => rows('Never does')).toEqual(['refund', 'delete']);
    await expect.element(page.getByRole('button', { name: 'Change “Refund orders”' })).toHaveFocus();
    expect(onValueCommit).toHaveBeenCalledWith({ alone: ['read', 'draft'], ask: ['send'], never: ['refund', 'delete'] });
  });

  it('has one cut without a level for never', async () => {
    await render(example({ defaultValue: { alone: ['read'], ask: ['draft', 'send'] } }));
    expect(page.getByRole('separator').elements()).toHaveLength(1);
    // What was in none of the lists has to ask.
    expect(rows('Asks first')).toEqual(['draft', 'send', 'refund', 'delete']);
  });

  it('stays where a controlling parent leaves it', async () => {
    const onValueCommit = vi.fn();
    await render(example({ value: start, onValueCommit }));
    document.querySelector<HTMLElement>('[data-slot="autonomy-cut"]')!.focus();
    await userEvent.keyboard('{End}');
    expect(rows('Does alone')).toEqual(['read', 'draft']);
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('cannot be changed when it is off', async () => {
    await render(example({ disabled: true }));
    await expect.element(cut()).toHaveAttribute('aria-disabled', 'true');
    await expect.element(page.getByRole('button', { name: 'Change “Send emails”' })).toBeDisabled();
    const { pull } = hold();
    pull(80);
    expect(rows('Does alone')).toEqual(['read', 'draft']);
  });
});
