import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Reasoning, ReasoningContent, ReasoningTrigger, type ReasoningProps } from './reasoning.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: ReasoningProps) {
  return (
    <Reasoning {...props}>
      <ReasoningTrigger />
      <ReasoningContent>Checking the return window.</ReasoningContent>
    </Reasoning>
  );
}

const trigger = page.getByRole('button');

describe('Reasoning', () => {
  it('is open while it streams and folds by itself afterwards', async () => {
    const screen = await render(<Example streaming />);
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect.element(trigger).toMatchTextContent('Thinking');
    await screen.rerender(<Example />);
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect.element(trigger).toMatchTextContent('Thought for 1 second');
  });

  it('lets the choice of the reader win over streaming', async () => {
    const onOpenChange = vi.fn();
    const screen = await render(<Example streaming onOpenChange={onOpenChange} />);
    trigger.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard(' ');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await screen.rerender(<Example onOpenChange={onOpenChange} />);
    await new Promise((resolve) => setTimeout(resolve, 800));
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(onOpenChange.mock.calls).toEqual([[false], [true]]);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('takes the duration from the backend and can be controlled', async () => {
    await render(<Example duration={8} open />);
    await expect.element(trigger).toMatchTextContent('Thought for 8 seconds');
    await trigger.click();
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('Reasoning, more', () => {
  it('leaves a short peek readable and fades only what runs past it', async () => {
    await render(<Example streaming />);
    const box = document.querySelector<HTMLElement>('[data-slot=reasoning-content]')!;
    // The fade is measured from the bottom, so one line is never washed out.
    expect(getComputedStyle(box).maskImage).toContain('to top');
  });

  it('can be open twice on one page', async () => {
    await render(
      <>
        <Example defaultOpen />
        <Example defaultOpen />
      </>,
    );
    expect((await findViolations()).join('\n')).toBe('');
  });
});
