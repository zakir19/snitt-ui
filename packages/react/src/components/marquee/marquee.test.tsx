import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Marquee, MarqueeItem, type MarqueeProps } from './marquee.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const names = ['Alder', 'Birch', 'Cedar', 'Douglas', 'Elm', 'Fir'];

function Line(props: MarqueeProps) {
  return (
    <div style={{ width: 300 }}>
      <Marquee aria-label="Trees" {...props}>
        {names.map((name) => (
          <MarqueeItem key={name}>
            <a href={`#${name}`}>{name}</a>
          </MarqueeItem>
        ))}
      </Marquee>
      <button type="button">After</button>
    </div>
  );
}

const track = () => document.querySelector<HTMLElement>('[data-slot=marquee-track]');
const animation = () => track()?.getAnimations()[0];
const rate = () => animation()?.playbackRate;
const pause = () => page.getByRole('button', { name: 'Pause scrolling' });

describe('Marquee', () => {
  it('moves, and the pause button brings it softly to a stop and back', async () => {
    const onPausedChange = vi.fn();
    await render(<Line onPausedChange={onPausedChange} />);
    await expect.poll(rate).toBe(1);
    await pause().click();
    await userEvent.unhover(pause());
    await expect.poll(rate).toBe(0);
    await page.getByRole('button', { name: 'Resume scrolling' }).click();
    await expect.poll(rate).toBe(1);
    expect(onPausedChange.mock.calls).toEqual([[true], [false]]);
  });

  it('can start paused', async () => {
    await render(<Line defaultPaused />);
    await expect.poll(rate).toBe(0);
  });

  it('rests while the pointer is on it', async () => {
    await render(<Line />);
    await expect.poll(rate).toBe(1);
    await userEvent.hover(page.getByRole('link', { name: 'Alder' }), { force: true });
    await expect.poll(rate).toBe(0);
    await userEvent.hover(page.getByRole('button', { name: 'After' }));
    await expect.poll(rate).toBe(1);
  });

  it('gives a screen reader and the keyboard each item once', async () => {
    await render(<Line />);
    await expect.poll(() => document.querySelectorAll('[data-ghost]').length).toBeGreaterThan(0);
    expect(page.getByRole('link').elements()).toHaveLength(names.length);
    await expect.poll(() => [...document.querySelectorAll('[data-ghost] a')].every((link) => link.getAttribute('tabindex') === '-1')).toBe(true);
  });

  it('stops for a focused link and keeps it in view', async () => {
    await render(<Line />);
    await expect.poll(rate).toBe(1);
    await userEvent.tab();
    await expect.element(pause()).toHaveFocus();
    for (const name of names) {
      await userEvent.tab();
      await expect.element(page.getByRole('link', { name })).toHaveFocus();
      expect(rate()).toBe(0);
      const view = document.querySelector('[data-slot=marquee-viewport]')!.getBoundingClientRect();
      const link = document.activeElement!.getBoundingClientRect();
      expect(link.left).toBeGreaterThanOrEqual(view.left - 1);
      expect(link.right).toBeLessThanOrEqual(view.right + 1);
    }
    await userEvent.tab();
    await expect.poll(rate).toBe(1);
  });

  it('moves the other way right to left', async () => {
    await render(
      <div dir="rtl">
        <Line />
      </div>,
    );
    await expect.poll(() => animation()).toBeDefined();
    const frames = (animation()!.effect as KeyframeEffect).getKeyframes();
    expect(Number.parseFloat(String(frames[1]?.translate))).toBeGreaterThan(0);
  });

  it('stops off screen', async () => {
    await render(
      <>
        <div style={{ height: 2000 }} />
        <Line />
      </>,
    );
    await expect.poll(() => animation()?.playState).toBe('paused');
    track()?.scrollIntoView();
    await expect.poll(() => animation()?.playState).toBe('running');
    window.scrollTo(0, 0);
  });

  it('stands still and wraps with reduced motion, without copies or a button', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await render(<Line />);
    await expect.element(page.getByRole('link', { name: 'Fir' })).toBeVisible();
    expect(animation()).toBeUndefined();
    expect(document.querySelector('[data-ghost]')).toBeNull();
    await expect.element(pause()).not.toBeInTheDocument();
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });
});
