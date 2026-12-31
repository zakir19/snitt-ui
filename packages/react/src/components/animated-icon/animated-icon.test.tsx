import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { AnimatedIcon, animatedIconNames } from './animated-icon.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('AnimatedIcon', () => {
  it.each(animatedIconNames)('%s keeps the same parts in both states, so they can move', async (name) => {
    const { container, rerender } = await render(<AnimatedIcon name={name} active={false} />);
    const before = [...container.querySelectorAll('svg *')];
    // A transition needs a first style to start from.
    before.forEach((element) => getComputedStyle(element).opacity);
    await rerender(<AnimatedIcon name={name} active />);
    const after = [...container.querySelectorAll('svg *')];
    expect(after).toEqual(before);
    expect(after.some((element) => element.getAnimations().length > 0)).toBe(true);
  });

  it('rings the bell when it is switched on, not when it arrives that way', async () => {
    const rings = () =>
      document.getAnimations().filter((animation) => animation instanceof CSSAnimation && animation.animationName === 'snitt-ring');
    const screen = await render(<AnimatedIcon name="bell" active />);
    expect(rings()).toHaveLength(0);
    await screen.rerender(<AnimatedIcon name="bell" active={false} />);
    await screen.rerender(<AnimatedIcon name="bell" active />);
    expect(rings()).toHaveLength(1);
  });
});
