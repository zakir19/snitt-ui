import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { Field, FieldLabel } from '../field/field.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Slider, SliderLabel, SliderValue } from './slider.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const thumb = (name: string) => page.getByRole('slider', { name });
const slot = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)];

describe('Slider', () => {
  it('moves with arrow keys, Page keys, Home and End', async () => {
    const onValueChange = vi.fn();
    await render(<Slider aria-label="Volume" defaultValue={40} onValueChange={(value) => onValueChange(value)} />);
    await userEvent.tab();
    await expect.element(thumb('Volume')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{PageUp}');
    await userEvent.keyboard('{End}');
    await userEvent.keyboard('{Home}');
    expect(onValueChange.mock.calls).toEqual([[41], [51], [100], [0]]);
  });

  it('names both thumbs of a range and shows the values', async () => {
    await render(
      <Slider defaultValue={[20, 60]}>
        <SliderLabel>Price</SliderLabel>
        <SliderValue />
      </Slider>,
    );
    await expect.element(thumb('Minimum')).toHaveAttribute('aria-valuenow', '20');
    await expect.element(thumb('Maximum')).toHaveAttribute('aria-valuenow', '60');
    expect(slot('slider-value')[0]?.textContent).toBe('20 – 60');
  });

  it('takes its name from its label', async () => {
    await render(
      <Slider defaultValue={5}>
        <SliderLabel>Zoom</SliderLabel>
      </Slider>,
    );
    await expect.element(thumb('Zoom')).toBeInTheDocument();
  });

  it('takes its name from a Field label', async () => {
    await render(
      <Field>
        <FieldLabel>Loudness</FieldLabel>
        <Slider defaultValue={5} />
      </Field>,
    );
    await expect.element(thumb('Loudness')).toBeInTheDocument();
  });

  it('cuts the track at the thumb, leaving a real gap on both sides', async () => {
    await render(
      <div style={{ width: 208 }}>
        <Slider aria-label="Volume" defaultValue={50} />
      </div>,
    );
    await settled();
    const [before, after] = slot('slider-piece');
    // 200px of track: the first piece ends 6px before the middle, the second starts 6px after it.
    expect(getComputedStyle(before!).clipPath).toContain('calc(50% + 6px)');
    expect(getComputedStyle(after!).clipPath).toContain('calc(50% + 6px)');
  });

  it('puts the thumb where the value is, and goes there when the value changes', async () => {
    const view = (value: number) => (
      <div style={{ width: 208 }}>
        <Slider aria-label="Volume" value={value} />
      </div>
    );
    const screen = await render(view(25));
    const left = () => {
      const control = slot('slider-control')[0]!.getBoundingClientRect();
      const box = slot('slider-thumb')[0]!.getBoundingClientRect();
      return Math.round(box.left + box.width / 2 - control.left);
    };
    await expect.poll(left).toBe(54);
    await screen.rerender(view(75));
    await expect.poll(left).toBe(154);
  });

  it('keeps thumbs the asked distance apart', async () => {
    const onValueChange = vi.fn();
    await render(
      <Slider defaultValue={[40, 50]} minStepsBetweenValues={10} onValueChange={(value) => onValueChange(value)} />,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('goes back to the default when the form is reset', async () => {
    await render(
      <form>
        <Slider aria-label="Volume" name="volume" defaultValue={40} />
      </form>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    document.querySelector('form')?.reset();
    await expect.element(thumb('Volume')).toHaveAttribute('aria-valuenow', '40');
  });

  it('glides again once the keyboard has left it', async () => {
    await render(
      <>
        <Slider aria-label="Volume" defaultValue={40} />
        <button>Next</button>
      </>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.tab();
    expect(slot('slider-control')[0]?.hasAttribute('data-keys')).toBe(false);
  });

  it('does not move when disabled', async () => {
    await render(<Slider aria-label="Volume" defaultValue={40} disabled />);
    await expect.element(thumb('Volume')).toBeDisabled();
  });
});

it('swaps Left and Right in a right to left app', async () => {
  const onValueChange = vi.fn();
  await render(
    <LocaleProvider locale="ar">
      <div dir="rtl">
        <Slider aria-label="Volume" defaultValue={40} onValueChange={(value) => onValueChange(value)} />
      </div>
    </LocaleProvider>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{ArrowLeft}');
  await userEvent.keyboard('{ArrowRight}');
  await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
  expect(onValueChange.mock.calls).toEqual([[41], [40], [50]]);
});

it('stops a range thumb at its neighbour on Home and End', async () => {
  const onValueChange = vi.fn();
  await render(<Slider defaultValue={[20, 60]} onValueChange={(value) => onValueChange(value)} />);
  await userEvent.tab();
  await userEvent.keyboard('{End}');
  await userEvent.keyboard('{Home}');
  expect(onValueChange.mock.calls).toEqual([[[60, 60]], [[0, 60]]]);
});

it('does not answer the pointer when disabled', async () => {
  await render(<Slider aria-label="Volume" defaultValue={40} disabled />);
  await userEvent.hover(slot('slider-thumb')[0]!, { force: true });
  await settled();
  expect(getComputedStyle(slot('slider-blade')[0]!).scale).toBe('none');
});
