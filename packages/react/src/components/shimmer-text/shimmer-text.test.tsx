import { beforeEach, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { ShimmerText } from './shimmer-text.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const root = () => document.querySelector<HTMLElement>('[data-slot=shimmer-text]')!;
const light = () => document.querySelector<HTMLElement>('[data-slot=shimmer-text-light]');

describe('ShimmerText', () => {
  // The browser is shared, so say which motion setting this is about.
  beforeEach(async () => {
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });

  it('passes at most three times over text that screen readers hear once', async () => {
    await render(<ShimmerText>Thinking</ShimmerText>);
    expect(light()?.getAttribute('aria-hidden')).toBe('true');
    const [pass] = light()!.getAnimations();
    expect(pass?.effect?.getTiming().iterations).toBe(3);
    // The text itself is never cut or faded.
    expect(getComputedStyle(root()).clipPath).toBe('none');
    expect(light()!.offsetWidth).toBe(root().offsetWidth);
  });

  it('starts again for a new step and is plain when done', async () => {
    const screen = await render(<ShimmerText times={1}>Reading</ShimmerText>);
    const first = light();
    expect(first!.getAnimations()[0]?.effect?.getTiming().iterations).toBe(1);
    await screen.rerender(<ShimmerText times={1}>Writing</ShimmerText>);
    expect(light()).not.toBe(first);
    await screen.rerender(<ShimmerText active={false}>Done</ShimmerText>);
    expect(light()).toBeNull();
    expect(root().textContent).toBe('Done');
  });

  it('does not move with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await render(<ShimmerText>Thinking</ShimmerText>);
      expect(getComputedStyle(light()!).display).toBe('none');
    } finally {
      await commands.emulateMedia({ reducedMotion: 'no-preference' });
    }
  });
});
