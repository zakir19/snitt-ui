import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Swap } from './swap.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Swap', () => {
  it('leaves nothing behind after an exchange', async () => {
    const { container, rerender } = await render(<Swap value={1}>Save</Swap>);
    await rerender(<Swap value={2}>Saved</Swap>);
    expect(container.querySelectorAll('[data-ghost]')).toHaveLength(1);
    await settled();
    await expect.poll(() => container.querySelectorAll('[data-ghost]').length).toBe(0);
    expect(container.textContent).toBe('Saved');
  });

  it('updates in place while the value stays the same', async () => {
    const { container, rerender } = await render(<Swap value="count">1 item</Swap>);
    await rerender(<Swap value="count">2 items</Swap>);
    expect(container.querySelector('[data-ghost]')).toBeNull();
    expect(container.textContent).toBe('2 items');
  });

  it('hides the leaving copy and drops its ids', async () => {
    const { container, rerender } = await render(
      <Swap value={1}>
        <span id="label">Copy</span>
      </Swap>,
    );
    await rerender(
      <Swap value={2}>
        <span id="label">Copied</span>
      </Swap>,
    );
    const ghost = container.querySelector('[data-ghost]');
    expect(ghost?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('#label')).toHaveLength(1);
  });

  it('lets the box grow to the new width instead of jumping', async () => {
    const { container, rerender } = await render(<Swap value={1}>Hi</Swap>);
    const box = container.querySelector('[data-slot=swap]') as HTMLElement;
    const start = box.getBoundingClientRect().width;
    await rerender(<Swap value={2}>A much longer label</Swap>);
    expect(box.getBoundingClientRect().width).toBeLessThan(start * 2);
    await settled();
    expect(box.getBoundingClientRect().width).toBeGreaterThan(start * 3);
    await expect.element(page.getByText('A much longer label')).toBeVisible();
  });

  it('ends at the right width when the value changes again halfway', async () => {
    const { container, rerender } = await render(<Swap value={1}>Hi</Swap>);
    const box = container.querySelector('[data-slot=swap]') as HTMLElement;
    await rerender(<Swap value={2}>A much longer label</Swap>);
    for (const animation of box.getAnimations()) animation.pause();
    await rerender(<Swap value={3}>Yes</Swap>);
    for (const animation of box.getAnimations()) animation.finish();
    expect(box.offsetWidth).toBe((box.querySelector(':scope > :not([data-ghost])') as HTMLElement).offsetWidth);
    expect(box.getAnimations()).toHaveLength(0);
  });

  it('passes other props to its box', async () => {
    const { container } = await render(
      <Swap value={1} id="state" data-testid="state">
        Paid
      </Swap>,
    );
    expect(container.querySelector('[data-slot=swap]')?.id).toBe('state');
  });
});
