import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Glider } from './glider.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example({ invert }: { invert?: boolean }) {
  const [active, setActive] = useState(0);
  return (
    <div className="relative isolate flex" data-testid="group">
      {[80, 140, 60].map((width, index) => (
        <button
          key={width}
          type="button"
          data-active={index === active || undefined}
          onClick={() => setActive(index)}
          style={{ width, height: 30 }}
        >
          Item {index + 1}
        </button>
      ))}
      <button type="button" onClick={() => setActive(-1)}>
        None
      </button>
      <Glider match="[data-active]" invert={invert} />
    </div>
  );
}

const glider = () => document.querySelector<HTMLElement>('[data-slot=glider]');
const box = () => {
  const { left, width } = glider()?.getBoundingClientRect() ?? { left: 0, width: 0 };
  const origin = page.getByTestId('group').element().getBoundingClientRect().left;
  return [Math.round(left - origin), Math.round(width)];
};
const click = (name: string) => page.getByRole('button', { name }).click();

describe('Glider', () => {
  it('lies under the active item from the start', async () => {
    await render(<Example />);
    expect(box()).toEqual([0, 80]);
    expect(glider()?.hasAttribute('data-on')).toBe(true);
  });

  it('slides, stretches on the way and lands on the new item', async () => {
    await render(<Example />);
    await click('Item 2');
    const animations = glider()?.getAnimations() ?? [];
    expect(animations.length).toBeGreaterThan(0);
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = 90;
    }
    const [left = 0, width = 0] = box();
    // The front edge is ahead of the back one, so halfway it is wider than either item.
    expect(left + width).toBeGreaterThan(150);
    expect(left).toBeLessThan(60);
    animations.forEach((animation) => animation.finish());
    await settled();
    expect(box()).toEqual([80, 140]);
  });

  it('fades away when nothing is active, and comes back without sliding', async () => {
    await render(<Example />);
    await click('None');
    await expect.poll(() => glider()?.hasAttribute('data-on')).toBe(false);
    await click('Item 3');
    await expect.poll(() => glider()?.hasAttribute('data-on')).toBe(true);
    expect(glider()?.getAnimations().some((animation) => !(animation instanceof CSSTransition))).toBe(false);
    expect(box()).toEqual([220, 60]);
  });

  it('does not slide with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await render(<Example />);
    await click('Item 2');
    await expect.poll(box).toEqual([80, 140]);
    expect(glider()?.getAnimations().some((animation) => !(animation instanceof CSSTransition))).toBe(false);
    await commands.emulateMedia({ reducedMotion: null });
  });

  it('turns the text it covers to the opposite colour, and hides the copies', async () => {
    const { container } = await render(<Example invert />);
    const copies = [...(glider()?.children ?? [])] as HTMLElement[];
    expect(copies.map((copy) => copy.textContent)).toEqual(['Item 1', 'Item 2', 'Item 3', 'None']);
    expect(getComputedStyle(copies[0] as HTMLElement).color).toBe(getComputedStyle(glider() as HTMLElement).color);
    expect(page.getByRole('button', { name: 'Item 1' }).elements()).toHaveLength(1);
    expect(getComputedStyle(glider() as HTMLElement).clipPath).toMatch(/^inset\(0px \d+/);
    expect(container.querySelectorAll('[data-gliding=invert]')).toHaveLength(1);
  });

  it.each([false, true])('measures a box that has scrolled, down and sideways (invert: %s)', async (invert) => {
    await render(
      <div className="relative isolate flex flex-col overflow-auto" data-testid="group" style={{ width: 100, height: 90 }}>
        {[1, 2, 3, 4, 5, 6].map((row) => (
          <button key={row} type="button" data-active={row === 5 || undefined} style={{ width: 180, height: 30, flexShrink: 0 }}>
            Row {row}
          </button>
        ))}
        <Glider match="[data-active]" invert={invert} />
      </div>,
    );
    await settled();
    const row = page.getByRole('button', { name: 'Row 5' }).element().getBoundingClientRect();
    const own = glider() as HTMLElement;
    const layer = own.getBoundingClientRect();
    if (!invert) {
      expect([Math.round(layer.top), Math.round(layer.width), Math.round(layer.height)]).toEqual([Math.round(row.top), 180, 30]);
      return;
    }
    // The layer reaches as far as the rows do, and its window is the row.
    // The computed value leaves out what repeats, as `margin` does.
    const insets = (/inset\((.*?)(?: round|\))/.exec(getComputedStyle(own).clipPath)?.[1] ?? '').split(' ').map(Number.parseFloat);
    const [top = 0, right = top, bottom = top, left = right] = insets;
    expect([layer.width - left - right, layer.height - top - bottom].map(Math.round)).toEqual([180, 30]);
    expect(Math.round(layer.top + top)).toBe(Math.round(row.top));
  });

  it('lets one class change its corners', async () => {
    await render(
      <div className="relative isolate">
        <Glider match="[data-active]" className="rounded-md" />
        <span className="rounded-md" data-testid="md" />
      </div>,
    );
    expect(getComputedStyle(glider() as HTMLElement).borderTopLeftRadius).toBe(
      getComputedStyle(page.getByTestId('md').element()).borderTopLeftRadius,
    );
  });

  it('keeps its speed when the choice changes halfway', async () => {
    await render(<Example invert />);
    await click('Item 3');
    const [first] = glider()?.getAnimations().filter((animation) => !(animation instanceof CSSTransition)) ?? [];
    expect(first).toBeDefined();
    // Slowed right down, so a busy machine cannot let it finish before the next click.
    if (first) {
      first.playbackRate = 0.01;
      first.currentTime = 90;
    }
    await click('Item 2');
    const running = glider()?.getAnimations().filter((animation) => !(animation instanceof CSSTransition)) ?? [];
    expect(running).toHaveLength(1);
    expect(first?.playState).toBe('idle');
    await settled();
    expect(getComputedStyle(glider() as HTMLElement).clipPath).toContain('80px');
  });

  it('keeps working when the app takes a ref', async () => {
    let element: HTMLSpanElement | null = null;
    await render(
      <div className="relative isolate">
        <a href="#orders" aria-current="page">
          Orders
        </a>
        <Glider match="[aria-current=page]" ref={(node) => void (element = node)} />
      </div>,
    );
    expect(element).toBe(glider());
    expect(glider()?.hasAttribute('data-on')).toBe(true);
  });

  it('does not settle on one of its own copies when nothing is active', async () => {
    function Wrapped() {
      const [active, setActive] = useState(true);
      return (
        <div className="relative isolate flex">
          <span>
            <button type="button" data-active={active || undefined} onClick={() => setActive(false)}>
              Orders
            </button>
          </span>
          <Glider match="[data-active]" invert />
        </div>
      );
    }
    await render(<Wrapped />);
    await click('Orders');
    await expect.poll(() => glider()?.hasAttribute('data-on')).toBe(false);
  });
});
