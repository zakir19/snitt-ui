import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { SegmentedControl, SegmentedControlItem, type SegmentedControlProps } from './segmented-control.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const radio = (name: string) => page.getByRole('radio', { name });
const ink = () => document.querySelector<HTMLElement>('[data-slot="glider"]')!;
const item = (name: string) => radio(name).element().parentElement!;

/** Where the loose piece is, read back from its clip. */
function pieceLeft(): number {
  const parts = /inset\((.+?) round/.exec(ink().style.clipPath)![1]!.split(' ').map(parseFloat);
  return parts[3] ?? parts[1] ?? 0;
}

function Period(props: SegmentedControlProps) {
  return (
    <SegmentedControl defaultValue="day" aria-label="Period" {...props}>
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week">Week</SegmentedControlItem>
      <SegmentedControlItem value="month">Month</SegmentedControlItem>
    </SegmentedControl>
  );
}

function fire(target: Element, type: string, x: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: 10 }),
  );
}

/** A slow drag by `distance` pixels that rests before letting go, so there is no throw. */
async function drag(from: string, distance: number) {
  const target = radio(from).element();
  const root = target.closest<HTMLElement>('[data-slot="segmented-control"]')!;
  // Synthetic pointers cannot be captured.
  root.setPointerCapture = () => {};
  const x = target.getBoundingClientRect().left + 5;
  fire(target, 'pointerdown', x);
  fire(target, 'pointermove', x + distance / 2);
  fire(target, 'pointermove', x + distance);
  await new Promise((resolve) => setTimeout(resolve, 80));
  fire(target, 'pointerup', x + distance);
}

describe('SegmentedControl', () => {
  it('always has one choice and reports changes', async () => {
    const onValueChange = vi.fn();
    await render(<Period onValueChange={(value) => onValueChange(value)} />);
    await radio('Week').click();
    await expect.element(radio('Week')).toBeChecked();
    await expect.element(radio('Day')).not.toBeChecked();
    await radio('Week').click();
    expect(onValueChange.mock.calls).toEqual([['week']]);
  });

  it('is one tab stop where arrows choose', async () => {
    await render(
      <>
        <Period />
        <button type="button">After</button>
      </>,
    );
    await userEvent.tab();
    await expect.element(radio('Day')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(radio('Week')).toHaveFocus();
    await expect.element(radio('Week')).toBeChecked();
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('works controlled, and the piece follows the value', async () => {
    const screen = await render(<Period value="day" />);
    await settled();
    await radio('Month').click();
    await expect.element(radio('Day')).toBeChecked();
    screen.rerender(<Period value="month" />);
    await expect.poll(() => Math.round(pieceLeft())).toBe(item('Month').offsetLeft);
  });

  it('submits its value with a form', async () => {
    await render(
      <form>
        <Period name="period" />
      </form>,
    );
    await radio('Month').click();
    expect(new FormData(document.querySelector('form')!).get('period')).toBe('month');
  });

  it('takes a ref and still slides its piece', async () => {
    const ref = createRef<HTMLDivElement>();
    await render(<Period ref={ref} />);
    await settled();
    expect(ref.current?.getAttribute('data-slot')).toBe('segmented-control');
    expect(ref.current?.hasAttribute('data-gliding')).toBe(true);
    await radio('Month').click();
    await expect.poll(() => Math.round(pieceLeft())).toBe(item('Month').offsetLeft);
  });

  it('goes back with a form reset', async () => {
    await render(
      <form>
        <Period name="period" />
        <button type="reset">Reset</button>
      </form>,
    );
    await radio('Month').click();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.element(radio('Day')).toBeChecked();
    expect(new FormData(document.querySelector('form')!).get('period')).toBe('day');
    await expect.poll(() => Math.round(pieceLeft())).toBe(item('Day').offsetLeft);
  });

  it('can be dragged to another option', async () => {
    const onValueChange = vi.fn();
    await render(<Period onValueChange={(value) => onValueChange(value)} />);
    await settled();
    await drag('Day', item('Month').offsetLeft - item('Day').offsetLeft);
    await expect.element(radio('Month')).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith('month');
    await expect.poll(() => Math.round(pieceLeft())).toBe(item('Month').offsetLeft);
  });

  it('springs back when a drag ends where it began, even pulled past the end', async () => {
    const onValueChange = vi.fn();
    await render(<Period onValueChange={onValueChange} />);
    await settled();
    await drag('Day', -200);
    await expect.element(radio('Day')).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.poll(() => Math.round(pieceLeft())).toBe(item('Day').offsetLeft);
  });

  it('keeps even widths and fills its row when asked', async () => {
    await render(
      <div style={{ width: 300 }}>
        <Period className="w-full" />
      </div>,
    );
    await settled();
    const widths = ['Day', 'Week', 'Month'].map((name) => item(name).offsetWidth);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
    expect(widths.reduce((sum, width) => sum + width, 0)).toBeGreaterThan(290);
  });

  it('cuts the outer corners full and lets the chosen part clear', async () => {
    await render(<Period />);
    await settled();
    expect(getComputedStyle(item('Day')).borderStartStartRadius).toBe('10px');
    expect(getComputedStyle(item('Day')).borderStartEndRadius).toBe('3px');
    expect(getComputedStyle(item('Month')).borderStartEndRadius).toBe('10px');
    expect(item('Day').style.getPropertyValue('--under')).toBe('0');
    expect(item('Week').style.getPropertyValue('--under')).toBe('1');
  });

  it('draws the chosen option by itself before it is interactive', async () => {
    await render(<Period />);
    await settled();
    const root = document.querySelector('[data-slot="segmented-control"]')!;
    root.removeAttribute('data-gliding');
    await settled();
    expect(getComputedStyle(radio('Day').element()).borderStartStartRadius).toBe('20px');
  });

  it('travels to a pressed option, and squares up on the way', async () => {
    await render(<Period />);
    await settled();
    const from = pieceLeft();
    const seen: { left: number; radius: number }[] = [];
    let frame = 0;
    const watch = () => {
      seen.push({ left: pieceLeft(), radius: parseFloat(ink().style.clipPath.split('round ')[1]!) });
      frame = requestAnimationFrame(watch);
    };
    await radio('Month').click();
    watch();
    await expect.poll(() => Math.round(pieceLeft())).toBe(item('Month').offsetLeft);
    cancelAnimationFrame(frame);
    const between = seen.filter(({ left }) => left > from + 4 && left < item('Month').offsetLeft - 4);
    expect(between.length).toBeGreaterThan(2);
    expect(Math.min(...between.map(({ radius }) => radius))).toBeLessThan(12);
  });

  it('jumps with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await render(<Period />);
    await radio('Month').click();
    await expect.poll(() => Math.round(pieceLeft()), { timeout: 100 }).toBe(item('Month').offsetLeft);
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });

  it('can be disabled as a whole', async () => {
    await render(<Period disabled />);
    await expect.element(radio('Week')).toHaveAttribute('data-disabled');
    (radio('Week').element() as HTMLElement).click();
    await expect.element(radio('Day')).toBeChecked();
  });
});
