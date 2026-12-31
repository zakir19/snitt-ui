import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { StatusDot } from './status-dot.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('StatusDot', () => {
  it('names itself, or stays quiet with an empty label', async () => {
    const screen = await render(<StatusDot status="busy" />);
    await expect.element(page.getByRole('img', { name: 'Busy' })).toBeVisible();
    await screen.rerender(<StatusDot status="busy" label="" />);
    expect(page.getByRole('img').query()).toBeNull();
  });

  it('ripples when it changes, not when it appears', async () => {
    const screen = await render(<StatusDot status="online" />);
    const ripple = () => document.querySelector('[data-slot=status-dot] > span')!;
    expect(ripple().getAnimations()).toHaveLength(0);
    await screen.rerender(<StatusDot status="away" />);
    await expect.poll(() => ripple().getAnimations().length).toBe(1);
  });
});
