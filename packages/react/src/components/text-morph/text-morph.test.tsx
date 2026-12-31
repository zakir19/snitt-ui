import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { TextMorph } from './text-morph.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const letters = (root: Element) => [...root.querySelectorAll('[data-letter]:not([data-ghost])')];

describe('TextMorph', () => {
  it('keeps the elements of the letters both texts share', async () => {
    const { container, rerender } = await render(<TextMorph>Save</TextMorph>);
    const before = letters(container);
    await rerender(<TextMorph>Saved</TextMorph>);
    const after = letters(container);
    expect(after.slice(0, 4)).toEqual(before);
    expect(after).toHaveLength(5);
    expect(container.querySelector('.sr-only')?.textContent).toBe('Saved');
  });

  it('removes the letters that left', async () => {
    const { container, rerender } = await render(<TextMorph>Following</TextMorph>);
    await rerender(<TextMorph>Follow</TextMorph>);
    expect(container.querySelectorAll('[data-ghost]').length).toBeGreaterThan(0);
    await settled();
    await expect.poll(() => container.querySelectorAll('[data-ghost]').length).toBe(0);
  });

  it('never splits scripts whose letters join', async () => {
    const { container } = await render(<TextMorph>حفظ</TextMorph>);
    expect(letters(container)).toHaveLength(1);
  });

  it('does not shove the letters sideways inside a button that gets narrower', async () => {
    const at = (text: string) => (
      <button type="button">
        <TextMorph>{text}</TextMorph>
      </button>
    );
    const { container, rerender } = await render(at('Following'));
    const first = () => (letters(container)[0] as HTMLElement).getBoundingClientRect().left;
    const inset = () => first() - (container.querySelector('button') as HTMLElement).getBoundingClientRect().left;
    const before = inset();
    await rerender(at('Follow'));
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
    expect(Math.abs(inset() - before)).toBeLessThan(1);
  });
});
