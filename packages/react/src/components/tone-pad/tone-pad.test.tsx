import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { toneInstruction, TonePad, type TonePadProps, type ToneValue } from './tone-pad.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const ends = { x: ['More formal', 'Friendlier'], y: ['Shorter', 'Longer'] } as const;
const pad = (props: Partial<TonePadProps> = {}) => <TonePad aria-label="Tone" className="w-72" {...ends} {...props} />;
const across = () => page.getByRole('slider', { name: 'More formal or Friendlier' });
const upright = () => page.getByRole('slider', { name: 'Shorter or Longer' });
const area = () => document.querySelector<HTMLElement>('[data-slot="tone-pad-area"]')!;

function pointer(type: string, x: number, y: number): void {
  const box = area().getBoundingClientRect();
  area().dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, buttons: 1, clientX: box.left + box.width * x, clientY: box.top + box.height * y }),
  );
}

describe('TonePad', () => {
  it('moves both ways with the arrow keys, and focus goes along', async () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    await render(pad({ onValueChange, onValueCommit }));
    await expect.element(across()).toHaveAttribute('aria-valuetext', 'As it is');
    await userEvent.keyboard('{Tab}{ArrowRight}');
    await expect.element(across()).toHaveAttribute('aria-valuetext', 'A little friendlier');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.element(upright()).toHaveFocus();
    await expect.element(upright()).toHaveAttribute('aria-valuetext', 'Much shorter');
    // The edge is the end, so one more does nothing.
    await userEvent.keyboard('{ArrowDown}');
    expect(onValueChange.mock.calls.map(([value]) => value as ToneValue)).toEqual([{ x: 0.5, y: 0 }, { x: 0.5, y: -0.5 }, { x: 0.5, y: -1 }]);
    expect(onValueCommit).toHaveBeenCalledTimes(3);
  });

  it('goes to an edge with Home and End', async () => {
    await render(pad());
    await userEvent.keyboard('{Tab}{End}');
    await expect.element(across()).toHaveAttribute('aria-valuetext', 'Much friendlier');
    await userEvent.keyboard('{Home}');
    await expect.element(across()).toHaveAttribute('aria-valuetext', 'Much more formal');
  });

  it('turns left and right around in a right-to-left page', async () => {
    await render(<div dir="rtl">{pad()}</div>);
    await userEvent.keyboard('{Tab}{ArrowLeft}');
    await expect.element(across()).toHaveAttribute('aria-valuetext', 'A little friendlier');
  });

  it('follows a drag from stop to stop, and commits once', async () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    await render(pad({ onValueChange, onValueCommit }));
    vi.spyOn(area(), 'setPointerCapture').mockImplementation(() => undefined);
    pointer('pointerdown', 0.5, 0.5);
    for (const step of [0.55, 0.65, 0.75, 0.86]) pointer('pointermove', step, 0.5);
    await expect.element(across()).toHaveAttribute('aria-valuetext', 'Much friendlier');
    expect(area()).toHaveAttribute('data-grabbed');
    expect(onValueCommit).not.toHaveBeenCalled();
    pointer('lostpointercapture', 0.86, 0.5);
    await expect.poll(() => area().hasAttribute('data-grabbed')).toBe(false);
    expect(onValueCommit.mock.calls).toEqual([[{ x: 1, y: 0 }]]);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('asks for nothing when the dot is back where it was', async () => {
    const onValueCommit = vi.fn();
    await render(pad({ onValueCommit }));
    vi.spyOn(area(), 'setPointerCapture').mockImplementation(() => undefined);
    pointer('pointerdown', 0.5, 0.5);
    pointer('pointermove', 0.8, 0.5);
    pointer('pointermove', 0.5, 0.5);
    pointer('lostpointercapture', 0.5, 0.5);
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('steps with a press on a word', async () => {
    await render(pad());
    await page.getByText('Longer', { exact: true }).click();
    await expect.element(upright()).toHaveAttribute('aria-valuetext', 'A little longer');
  });

  it('stays where a controlling parent leaves it', async () => {
    await render(pad({ value: { x: 0, y: 0 } }));
    await userEvent.keyboard('{Tab}{ArrowRight}');
    await expect.element(across()).toHaveAttribute('aria-valuetext', 'As it is');
  });

  it('does nothing when it is off', async () => {
    const onValueChange = vi.fn();
    await render(pad({ disabled: true, onValueChange }));
    await expect.element(across()).toBeDisabled();
    pointer('pointerdown', 0.9, 0.1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps the dot where the cuts cross when the pad gets another size', async () => {
    function Example() {
      const [wide, setWide] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setWide(true)}>
            Wider
          </button>
          {pad({ value: { x: 1, y: 1 }, className: wide ? 'w-80' : 'w-48' })}
        </>
      );
    }
    await render(<Example />);
    await page.getByRole('button', { name: 'Wider' }).click();
    const dot = document.querySelector('[data-slot="tone-pad-thumb"]')!.getBoundingClientRect();
    const box = area().getBoundingClientRect();
    expect((dot.left + dot.width / 2 - box.left) / box.width).toBeCloseTo(0.86, 1);
    expect((dot.top + dot.height / 2 - box.top) / box.height).toBeCloseTo(0.14, 1);
  });

  it('writes the wish as one sentence', () => {
    expect(toneInstruction({ x: 0.5, y: -1 }, ends)).toBe('Make it much shorter and a little friendlier.');
    expect(toneInstruction({ x: -1, y: 0 }, ends)).toBe('Make it much more formal.');
    expect(toneInstruction({ x: 0, y: 0 }, ends)).toBe('');
  });
});
