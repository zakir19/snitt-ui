import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { DecisionDeck, type DecisionDeckProps, type DecisionItem } from './decision-deck.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const items: DecisionItem[] = [
  { id: 'refund', title: 'Refund Maja' },
  { id: 'order', title: 'Order trousers', content: <button type="button">See the numbers</button> },
  { id: 'price', title: 'Lower the price' },
];
const example = (props: Partial<DecisionDeckProps> = {}) => <DecisionDeck aria-label="Waiting" className="w-80" items={items} {...props} />;
const card = (name: string) => page.getByRole('group', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const top = (): HTMLElement => document.querySelector<HTMLElement>('[data-slot="decision-deck-card"]:not([data-ghost])')!;

function pointer(type: string, x: number, y = 20): void {
  const element = top();
  vi.spyOn(element, 'setPointerCapture').mockImplementation(() => undefined);
  const box = element.parentElement!.getBoundingClientRect();
  element.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, buttons: 1, clientX: box.left + x, clientY: box.top + y }),
  );
}

describe('DecisionDeck', () => {
  it('gives every answer with its question, and says what comes next', async () => {
    const onDecide = vi.fn();
    const onDecisionsChange = vi.fn();
    await render(example({ onDecide, onDecisionsChange }));
    await button('Approve').click();
    await expect.element(card('Order trousers')).toBeVisible();
    await expect.element(page.getByText('Approved: Refund Maja. Next: Order trousers', { exact: true })).toBeInTheDocument();
    await expect.element(button('Approve')).toHaveFocus();
    await button('Deny').click();
    await button('Approve').click();
    expect(onDecide.mock.calls).toEqual([['refund', 'approve'], ['order', 'deny'], ['price', 'approve']]);
    expect(onDecisionsChange).toHaveBeenLastCalledWith({ refund: 'approve', order: 'deny', price: 'approve' });
    // The buttons are gone, so focus is on what took their place.
    await expect.element(card('All decided')).toHaveFocus();
    await expect.element(page.getByText('2 approved · 1 denied')).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('answers with the arrow keys and takes back with Backspace', async () => {
    const onDecide = vi.fn();
    await render(example({ onDecide }));
    await userEvent.keyboard('{Tab}{ArrowRight}');
    await expect.element(card('Order trousers')).toBeVisible();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(card('Lower the price')).toBeVisible();
    await userEvent.keyboard('{Backspace}');
    await expect.element(card('Order trousers')).toBeVisible();
    await userEvent.keyboard('{Backspace}');
    await expect.element(card('Refund Maja')).toBeVisible();
    expect(onDecide.mock.calls).toEqual([['refund', 'approve'], ['order', 'deny'], ['order', null], ['refund', null]]);
    await expect.element(button('Take back the last answer')).toHaveAttribute('aria-disabled', 'true');
  });

  it('puts a question at the back', async () => {
    const onDecide = vi.fn();
    await render(example({ onDecide }));
    await userEvent.keyboard('{Tab}{ArrowDown}');
    await expect.element(card('Order trousers')).toBeVisible();
    await button('Later').click();
    await button('Later').click();
    await expect.element(card('Refund Maja')).toBeVisible();
    expect(onDecide).not.toHaveBeenCalled();
  });

  it('is approved by a throw to the right and comes back from a short pull', async () => {
    const onDecide = vi.fn();
    await render(example({ onDecide }));
    pointer('pointerdown', 40);
    for (const x of [50, 70, 80]) pointer('pointermove', x);
    expect(top().style.translate).toBe('40px');
    await new Promise((resolve) => setTimeout(resolve, 80)); // the finger rests, so there is no speed left
    pointer('pointerup', 80);
    expect(onDecide).not.toHaveBeenCalled();
    expect(top().style.translate).toBe('');

    pointer('pointerdown', 40);
    for (const x of [60, 100, 160, 200]) pointer('pointermove', x);
    await expect.poll(() => document.querySelector('[data-slot="decision-deck"]')?.getAttribute('data-lean')).toBe('approve');
    pointer('pointerup', 200);
    expect(onDecide.mock.calls).toEqual([['refund', 'approve']]);
    await expect.element(card('Order trousers')).toBeVisible();
    // The copy that flies on is gone after a moment.
    await expect.poll(() => document.querySelectorAll('[data-slot="decision-deck"] [data-slot="decision-deck-card"][data-ghost]').length).toBe(0);
  });

  it('means the other side in a right-to-left page', async () => {
    const onDecide = vi.fn();
    await render(<div dir="rtl">{example({ onDecide })}</div>);
    await userEvent.keyboard('{Tab}{ArrowLeft}');
    pointer('pointerdown', 240);
    for (const x of [200, 140, 80, 60]) pointer('pointermove', x);
    pointer('pointerup', 60);
    expect(onDecide.mock.calls).toEqual([['refund', 'approve'], ['order', 'approve']]);
  });

  it('scrolls instead of deciding when the finger goes down', async () => {
    const onDecide = vi.fn();
    await render(example({ onDecide }));
    pointer('pointerdown', 40, 10);
    pointer('pointermove', 48, 40);
    pointer('pointermove', 240, 44);
    pointer('pointerup', 240, 44);
    expect(onDecide).not.toHaveBeenCalled();
  });

  it('wants a careful one held, whatever is thrown or pressed', async () => {
    const onDecide = vi.fn();
    await render(example({ items: [{ id: 'delete', title: 'Delete customers', careful: true }, ...items], onDecide }));
    await userEvent.keyboard('{Tab}{ArrowRight}');
    pointer('pointerdown', 40);
    for (const x of [100, 200, 300]) pointer('pointermove', x);
    expect(Number.parseFloat(top().style.translate)).toBeLessThan(41);
    pointer('pointerup', 300);
    expect(onDecide).not.toHaveBeenCalled();
    await button('Hold to approve').click();
    await button('Press again').click();
    expect(onDecide.mock.calls).toEqual([['delete', 'approve']]);
    // Another button took its place, and focus did not fall to the top of the page.
    await expect.poll(() => document.querySelector('[data-slot="decision-deck"]')?.contains(document.activeElement)).toBe(true);
  });

  it('leaves the keys to a control inside the card', async () => {
    const onDecide = vi.fn();
    await render(example({ items: [items[1]!], onDecide }));
    await button('See the numbers').click();
    await userEvent.keyboard('{ArrowRight}');
    expect(onDecide).not.toHaveBeenCalled();
    await expect.element(button('Later')).toHaveAttribute('aria-disabled', 'true');
  });

  it('puts new questions at the back and keeps the one on top', async () => {
    const { rerender } = await render(example());
    await rerender(example({ items: [{ id: 'new', title: 'Answer Noor' }, ...items] }));
    await expect.element(card('Refund Maja')).toBeVisible();
    expect(document.querySelector('[data-slot="decision-deck-status"]')?.textContent).toContain('4');
  });

  it('shows what a controlling parent says', async () => {
    const onDecisionsChange = vi.fn();
    await render(example({ decisions: { refund: 'deny' }, onDecisionsChange }));
    await expect.element(card('Order trousers')).toBeVisible();
    await button('Approve').click();
    expect(onDecisionsChange).toHaveBeenCalledWith({ refund: 'deny', order: 'approve' });
    await expect.element(card('Order trousers')).toBeVisible();
  });
});
