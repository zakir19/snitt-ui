import { describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { glideFrom, motion, prefersReducedMotion } from './motion.ts';

function box(): HTMLElement {
  const element = document.createElement('div');
  element.style.cssText = 'position:absolute;left:0;top:0;width:10px;height:10px';
  document.body.append(element);
  return element;
}
const leftOf = (element: Element) => element.getBoundingClientRect().left;

describe('glideFrom', () => {
  it('starts at the old place and ends at the new one', async () => {
    const element = box();
    const animation = glideFrom(element, { x: 100 });
    animation?.pause();
    if (animation) animation.currentTime = 0;
    expect(leftOf(element)).toBeCloseTo(100, 0);
    animation?.finish();
    expect(leftOf(element)).toBe(0);
    element.remove();
  });

  it('hands over place and speed when the target changes halfway', async () => {
    const element = box();
    const first = glideFrom(element, { x: 200 });
    await first?.ready;
    if (first) first.currentTime = 100;
    const before = leftOf(element);
    // The element is now laid out 50 pixels further left than before.
    const second = glideFrom(element, { x: 50 });
    expect(leftOf(element)).toBeCloseTo(before + 50, 0);
    // It was moving left already, so it keeps going from the first frame.
    second?.pause();
    if (second) second.currentTime = 16;
    expect(before + 50 - leftOf(element)).toBeGreaterThan(6);
    element.remove();
  });
});

describe('motion', () => {
  it('keeps fades and drops movement when the system asks for less', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    const element = box();
    expect(motion(element, { translate: ['0 20px', '0 0'] })).toBeUndefined();
    const fade = motion(element, { opacity: [0, 1], clipPath: ['inset(50%)', 'inset(0)'] });
    const frames = (fade!.effect as KeyframeEffect).getKeyframes();
    expect(frames[0]).toHaveProperty('opacity');
    expect(frames[0]).not.toHaveProperty('clipPath');
    await commands.emulateMedia({ reducedMotion: null });
    element.remove();
  });

  it('does the same when the app itself asks for less', () => {
    const element = box();
    document.documentElement.dataset.motion = 'paused';
    expect(prefersReducedMotion()).toBe(true);
    expect(motion(element, { translate: ['0 20px', '0 0'] })).toBeUndefined();
    delete document.documentElement.dataset.motion;
    expect(prefersReducedMotion()).toBe(false);
    element.remove();
  });
});
