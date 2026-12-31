import { beforeEach, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { WorkingText } from './working-text.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const root = () => document.querySelector<HTMLElement>('[data-slot=working-text]')!;
const words = () => root().firstElementChild as HTMLElement;
const ahead = () => document.querySelector<HTMLElement>('[data-slot=working-text-ahead]');

describe('WorkingText', () => {
  // The browser is shared, so say which motion setting this is about.
  beforeEach(async () => {
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });

  it('is cut at most three times, and screen readers hear the words once', async () => {
    await render(<WorkingText>Thinking</WorkingText>);
    expect(ahead()?.getAttribute('aria-hidden')).toBe('true');
    expect(ahead()!.getAnimations()[0]?.effect?.getTiming().iterations).toBe(3);
    expect(ahead()!.offsetWidth).toBe(root().offsetWidth);
    expect(root().textContent).toBe('Thinking');
  });

  it('has the words once in the page, also when a value is part of them', async () => {
    const order = 'NL-1042';
    const screen = await render(<WorkingText>Reading order {order}</WorkingText>);
    await expect.element(screen.getByText('Reading order NL-1042')).toBeVisible();
    expect(ahead()!.dataset.words).toBe('Reading order NL-1042');
  });

  it('shows every letter once, on one side of the cut or the other', async () => {
    await render(<WorkingText times={1}>Thinking</WorkingText>);
    for (const part of [words(), ahead()!]) {
      const [run] = part.getAnimations();
      run!.pause();
      run!.currentTime = 750;
    }
    const [, right] = getComputedStyle(words()).clipPath.match(/inset\(\S+ (\S+) /)!;
    const [, left] = getComputedStyle(ahead()!).clipPath.match(/ (\S+)\)$/)!;
    // What one side leaves out is where the other begins.
    const share = (value: string): number => (value.includes('%') ? parseFloat(value.match(/([\d.]+)%/)![1]!) : 0);
    expect(share(right!) + share(left!)).toBeCloseTo(100, 0);
  });

  it('starts again for a new step and is plain when done', async () => {
    const screen = await render(<WorkingText times={1}>Reading</WorkingText>);
    const first = ahead();
    expect(first!.getAnimations()[0]?.effect?.getTiming().iterations).toBe(1);
    await screen.rerender(<WorkingText times={1}>Writing</WorkingText>);
    expect(ahead()).not.toBe(first);
    await screen.rerender(<WorkingText active={false}>Done</WorkingText>);
    expect(ahead()).toBeNull();
    expect(root().textContent).toBe('Done');
    expect(getComputedStyle(words()).clipPath).toBe('none');
  });

  it('does not move with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await render(<WorkingText>Thinking</WorkingText>);
      expect(getComputedStyle(ahead()!).display).toBe('none');
      expect(getComputedStyle(words()).clipPath).toBe('none');
    } finally {
      await commands.emulateMedia({ reducedMotion: 'no-preference' });
    }
  });
});
