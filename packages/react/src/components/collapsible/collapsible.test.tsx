import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger, type CollapsibleProps } from './collapsible.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const trigger = () => page.getByRole('button', { name: 'Details' });
const content = () => document.querySelector<HTMLElement>('[data-slot=collapsible-content]')!;

function Example(props: CollapsibleProps) {
  return (
    <Collapsible {...props}>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      <CollapsibleContent>
        <input aria-label="Door code" />
      </CollapsibleContent>
    </Collapsible>
  );
}

describe('Collapsible', () => {
  it('opens and closes with the pointer, Enter and Space', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={(open) => onOpenChange(open)} />);
    await trigger().click();
    await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Enter}');
    await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard(' ');
    await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it('follows a controlled value', async () => {
    const { rerender } = await render(<Example open={false} />);
    await trigger().click();
    await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
    await rerender(<Example open />);
    await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps what was typed, and takes no space while closed', async () => {
    await render(<Example defaultOpen />);
    const input = page.getByRole('textbox', { name: 'Door code' });
    await input.fill('4711');
    await trigger().click();
    await settled();
    await expect.poll(() => content().getBoundingClientRect().height).toBe(0);
    await trigger().click();
    await expect.element(input).toHaveValue('4711');
  });

  it('can be interrupted halfway', async () => {
    await render(<Example />);
    await trigger().click();
    await trigger().click();
    await trigger().click();
    await settled();
    await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(content().getBoundingClientRect().height).toBeGreaterThan(10);
  });

  it('springs its height open instead of jumping there', async () => {
    await render(<Example />);
    await trigger().click();
    const running = () =>
      content()
        .getAnimations()
        .map((animation) => (animation as CSSTransition).transitionProperty);
    await expect.poll(running).toContain('height');
  });
});
