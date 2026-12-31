import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { AutoHeight } from './auto-height.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const Example = ({ height }: { height: number }) => (
  <AutoHeight>
    <div style={{ height }} />
  </AutoHeight>
);

describe('AutoHeight', () => {
  it('moves to the new height instead of jumping', async () => {
    const { container, rerender } = await render(<Example height={100} />);
    const box = container.querySelector('[data-slot=auto-height]') as HTMLElement;
    await rerender(<Example height={300} />);
    await expect.poll(() => box.getAnimations().length).toBe(1);
    expect(box.offsetHeight).toBeLessThan(300);
    await settled();
    expect(box.offsetHeight).toBe(300);
    expect(getComputedStyle(box).overflow).toBe('visible');
  });

  it('follows at once when only the window changed', async () => {
    const { container } = await render(
      <div className="w-96" data-testid="frame">
        <AutoHeight>
          <p>Text that needs more lines as soon as the space around it gets narrower than it was.</p>
        </AutoHeight>
      </div>,
    );
    const box = container.querySelector('[data-slot=auto-height]') as HTMLElement;
    const before = box.offsetHeight;
    (container.querySelector('[data-testid=frame]') as HTMLElement).style.width = '120px';
    await expect.poll(() => box.offsetHeight).toBeGreaterThan(before);
    await new Promise(requestAnimationFrame);
    expect(box.getAnimations()).toEqual([]);
  });

  it('keeps working when the app takes a ref, and counts padding on the box', async () => {
    let element: HTMLDivElement | null = null;
    const ref = (node: HTMLDivElement | null) => void (element = node);
    const at = (height: number) => (
      <AutoHeight ref={ref} className="border-4 p-4">
        <div style={{ height }} />
      </AutoHeight>
    );
    const { container, rerender } = await render(at(100));
    const box = container.querySelector('[data-slot=auto-height]') as HTMLElement;
    expect(element).toBe(box);
    await rerender(at(300));
    await expect.poll(() => box.getAnimations().length).toBe(1);
    const [animation] = box.getAnimations();
    animation!.pause();
    // The last frame of the movement is the height the box then has, so nothing jumps.
    animation!.currentTime = Number(animation!.effect!.getComputedTiming().duration) - 0.01;
    expect(box.offsetHeight).toBe(340);
  });
});
