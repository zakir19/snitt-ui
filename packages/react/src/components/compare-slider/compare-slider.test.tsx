import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { CompareSlider, CompareSliderAfter, CompareSliderBefore, type CompareSliderProps } from './compare-slider.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Pair(props: CompareSliderProps) {
  return (
    <CompareSlider style={{ width: 200 }} {...props}>
      <CompareSliderBefore label="Before">
        <div style={{ height: 100 }} />
      </CompareSliderBefore>
      <CompareSliderAfter label="After">
        <div style={{ height: 100 }} />
      </CompareSliderAfter>
    </CompareSlider>
  );
}

const slider = () => page.getByRole('slider', { name: 'Comparison' });
const root = () => document.querySelector<HTMLElement>('[data-slot="compare-slider"]')!;

function press(type: string, x: number, y = 50) {
  const box = root().getBoundingClientRect();
  root().dispatchEvent(
    new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, clientX: box.left + x, clientY: box.top + y }),
  );
}

describe('CompareSlider', () => {
  it('is a slider that says how much shows, and follows the keys', async () => {
    const onValueChange = vi.fn();
    await render(<Pair onValueChange={onValueChange} />);
    await expect.element(slider()).toHaveAttribute('aria-valuetext', '50% of the first one showing');
    await userEvent.tab();
    await expect.element(slider()).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}');
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([52, 54, 52]);
    await userEvent.keyboard('{Home}');
    await expect.element(slider()).toHaveValue('0');
    await userEvent.keyboard('{End}');
    await expect.element(slider()).toHaveValue('100');
    await userEvent.keyboard('{PageDown}');
    await expect.element(slider()).toHaveValue('90');
  });

  it('mirrors the arrows and the pointer right to left', async () => {
    document.documentElement.dir = 'rtl';
    await render(<Pair />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(slider()).toHaveValue('52');
    press('pointerdown', 50);
    press('pointerup', 50);
    await expect.element(slider()).toHaveValue('75');
  });

  it('jumps to a press, follows a drag and opens the cut while held', async () => {
    await render(<Pair />);
    press('pointerdown', 50);
    await expect.element(slider()).toHaveValue('25');
    await expect.poll(() => root().dataset.held).toBe('true');
    expect(root().dataset.dragging).toBeUndefined();
    press('pointermove', 150);
    await expect.element(slider()).toHaveValue('75');
    await expect.poll(() => root().dataset.dragging).toBe('true');
    press('pointermove', 900);
    await expect.element(slider()).toHaveValue('100');
    press('pointerup', 900);
    await expect.poll(() => root().dataset.held).toBeUndefined();
  });

  it('runs down the picture when vertical', async () => {
    await render(<Pair orientation="vertical" />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(slider()).toHaveValue('52');
    await expect.element(slider()).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('stays put when disabled, and follows a controlled value', async () => {
    const screen = await render(<Pair disabled value={30} />);
    press('pointerdown', 150);
    await expect.element(slider()).toHaveValue('30');
    await expect.element(slider()).toBeDisabled();
    await screen.rerender(<Pair value={80} />);
    await expect.element(slider()).toHaveValue('80');
  });
});
