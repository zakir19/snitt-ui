import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { contrastOn, hexOf, readColor, writeColor } from './color.ts';
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerContrast,
  ColorPickerPanel,
  ColorPickerSwatches,
  ColorPickerTrigger,
  type ColorPickerProps,
} from './color-picker.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: Partial<ColorPickerProps>) {
  return (
    <Field>
      <FieldLabel>Tag colour</FieldLabel>
      <ColorPicker defaultValue="#ff0000" {...props}>
        <ColorPickerTrigger />
        <ColorPickerContent />
      </ColorPicker>
    </Field>
  );
}

const trigger = () => page.getByRole('button', { name: /Tag colour/ });
const hexField = () => page.getByRole('textbox', { name: 'Hex colour' });
const open = async (): Promise<void> => {
  await trigger().click();
  await expect.element(page.getByRole('dialog', { name: 'Choose a colour' })).toBeVisible();
};

describe('reading and writing colours', () => {
  it('reads hex, rgb, hsl and oklch', () => {
    for (const text of ['#f00', 'ff0000', 'rgb(255, 0, 0)', 'rgb(255 0 0)', 'hsl(0, 100%, 50%)', 'oklch(0.62796 0.25768 29.2339)']) {
      expect(hexOf(readColor(text)!), text).toBe('#ff0000');
    }
    expect(readColor('pinkish')).toBeNull();
    expect(readColor('')).toBeNull();
  });

  it('keeps alpha in every notation', () => {
    for (const text of ['#ff000080', 'rgba(255, 0, 0, 0.5)', 'rgb(255 0 0 / 50%)', 'oklch(0.62796 0.25768 29.2339 / 0.5)']) {
      expect(writeColor(readColor(text)!, 'hex'), text).toBe('#ff000080');
    }
    expect(writeColor(readColor('#ff000080')!, 'rgb')).toBe('rgba(255, 0, 0, 0.5)');
    expect(writeColor(readColor('#ff0000')!, 'hsl')).toBe('hsl(0, 100%, 50%)');
    expect(writeColor(readColor('#ffffff')!, 'oklch')).toBe('oklch(1 0 0)');
  });

  it('measures contrast, mixing in what shows through', () => {
    const white = readColor('#ffffff')!;
    expect(contrastOn(readColor('#000000')!, white)).toBe(21);
    expect(contrastOn(readColor('#000000')!.withChannelValue('alpha', 0), white)).toBe(1);
  });
});

describe('ColorPicker', () => {
  it('names its button after the field and the colour, and focuses it from the label', async () => {
    await render(<Example />);
    await expect.element(trigger()).toHaveAccessibleName('Tag colour #FF0000');
    await page.getByText('Tag colour').click();
    await expect.element(trigger()).toHaveFocus();
  });

  it('opens with the keyboard and returns to the button on Escape', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect.element(trigger()).toHaveFocus();
  });

  it('has no violations while open, in both modes', async () => {
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      const screen = await render(<Example alpha />);
      await open();
      expect((await findViolations()).join('\n')).toBe('');
      await screen.unmount();
    }
  });

  it('applies typed hex on Enter and takes it back on Escape', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    await render(<Example onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
    await open();
    await hexField().fill('00ff00');
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('#00ff00');
    expect(onValueCommitted).toHaveBeenLastCalledWith('#00ff00');

    await hexField().fill('12');
    await userEvent.keyboard('{Escape}');
    await expect.element(hexField()).toHaveValue('#00FF00');
    await expect.element(page.getByRole('dialog')).toBeVisible();

    await hexField().fill('nonsense');
    await userEvent.keyboard('{Enter}');
    await expect.element(hexField()).toHaveValue('#00FF00');
  });

  it('switches format, steps with arrows and takes a pasted colour in any field', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={onValueChange} />);
    await open();
    await page.getByRole('radio', { name: 'RGB' }).click();
    const green = page.getByRole('textbox', { name: 'Green' });
    await green.click();
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith('#ff0b00');
    await green.fill('999');
    await userEvent.keyboard('{Enter}');
    await expect.element(green).toHaveValue('255');
    await green.fill('#1f55d6');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('#1f55d6');

  });

  it('shows the fields of the other notations', async () => {
    await render(<Example />);
    await open();
    await expect.element(page.getByRole('radiogroup', { name: 'Format' })).toBeVisible();
    await page.getByRole('radio', { name: 'OKLCH' }).click();
    await expect.element(page.getByRole('textbox', { name: 'Chroma' })).toBeVisible();
    await page.getByRole('radio', { name: 'HSL' }).click();
    await expect.element(page.getByRole('textbox', { name: 'Lightness' })).toBeVisible();
  });

  it('moves by keyboard on the area and the hue strip, and keeps the hue of a grey', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={onValueChange} />);
    await open();
    const hue = page.getByRole('slider', { name: 'Hue' });
    (hue.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledTimes(1);

    const area = page.getByRole('slider', { name: /Saturation and brightness/ }).first();
    (area.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onValueChange).toHaveBeenCalledTimes(2);

    // All the way to white and back: the hue is still where it was put.
    await hue.element().focus();
    await userEvent.keyboard('{End}');
    const before = (hue.element() as HTMLInputElement).value;
    area.element().focus();
    await userEvent.keyboard('{Home}{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}');
    expect((hue.element() as HTMLInputElement).value).toBe(before);
  });

  it('picks a swatch, controlled', async () => {
    const onValueChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState('#ff0000');
      return (
        <ColorPicker
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        >
          <ColorPickerPanel>
            <ColorPickerSwatches colors={[{ value: '#ff0000', label: 'Rowan' }, { value: '#2f5d50', label: 'Moss' }, '#1f55d6', 'not a colour']} />
          </ColorPickerPanel>
        </ColorPicker>
      );
    }
    await render(<Controlled />);
    await expect.element(page.getByRole('radio', { name: 'Rowan' })).toBeChecked();
    expect(page.getByRole('radio').elements()).toHaveLength(3);
    await page.getByRole('radio', { name: 'Moss' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith('#2f5d50');
    await expect.element(page.getByRole('radio', { name: 'Moss' })).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenLastCalledWith('#1f55d6');
  });

  it('shows the parent’s value when the parent says no', async () => {
    await render(<Example value="#ff0000" onValueChange={() => {}} />);
    await open();
    await hexField().fill('#00ff00');
    await userEvent.keyboard('{Enter}');
    await expect.element(hexField()).toHaveValue('#FF0000');
  });

  it('sends the value with a form and goes back on reset', async () => {
    await render(
      <form aria-label="Tag">
        <Example name="color" />
        <button type="reset">Start over</button>
      </form>,
    );
    const form = page.getByRole('form').element() as HTMLFormElement;
    expect(new FormData(form).get('color')).toBe('#ff0000');
    await open();
    await hexField().fill('#00ff00');
    await userEvent.keyboard('{Enter}{Escape}');
    expect(new FormData(form).get('color')).toBe('#00ff00');
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect.poll(() => new FormData(form).get('color')).toBe('#ff0000');
  });

  it('does not open when disabled, and does not change when read only', async () => {
    const onValueChange = vi.fn();
    const screen = await render(<Example disabled />);
    await expect.element(trigger()).toBeDisabled();
    await screen.unmount();

    await render(<Example readOnly onValueChange={onValueChange} />);
    await open();
    await expect.element(hexField()).toHaveAttribute('readonly');
    const hue = page.getByRole('slider', { name: 'Hue' }).element() as HTMLElement;
    hue.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('gives the verdict with the ratio', async () => {
    await render(
      <ColorPicker defaultValue="#777777">
        <ColorPickerPanel>
          <ColorPickerContrast />
        </ColorPickerPanel>
      </ColorPicker>,
    );
    await expect.element(page.getByText('Large text only')).toBeVisible();
    await expect.element(page.getByText('4.47', { exact: true }).first()).toBeInTheDocument();
  });

  it('slides the handles to a typed value, and not with reduced motion', async () => {
    await render(<Example />);
    await open();
    await settled();
    const moving = () =>
      [...document.querySelectorAll('[data-slot=color-picker-thumb]')].flatMap((thumb) => thumb.getAnimations()).length;
    await hexField().fill('#80c0a0');
    await userEvent.keyboard('{Enter}');
    expect(moving()).toBeGreaterThan(0);

    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await settled();
    await hexField().fill('#204060');
    await userEvent.keyboard('{Enter}');
    expect(moving()).toBe(0);
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });
});
