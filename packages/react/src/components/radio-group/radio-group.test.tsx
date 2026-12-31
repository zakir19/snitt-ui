import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { Field, FieldLabel } from '../field/field.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { RadioGroup, RadioGroupItem } from './radio-group.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const radio = (name: string) => page.getByRole('radio', { name, exact: true });
const dot = (name: string) => radio(name).element().querySelector('[data-slot=radio-group-dot]') as HTMLElement;

function Sizes({ onValueChange, orientation }: { onValueChange?: (value: string) => void; orientation?: 'horizontal' }) {
  return (
    <form>
      <RadioGroup aria-label="Size" name="size" defaultValue="m" orientation={orientation} onValueChange={(value) => onValueChange?.(value)}>
        {['s', 'm', 'l'].map((size) => (
          <Field key={size} orientation="inline">
            <RadioGroupItem value={size} />
            <FieldLabel>{size.toUpperCase()}</FieldLabel>
          </Field>
        ))}
      </RadioGroup>
    </form>
  );
}

describe('RadioGroup', () => {
  it('is one tab stop where arrows choose, and Space keeps the choice', async () => {
    const onValueChange = vi.fn();
    await render(<Sizes onValueChange={onValueChange} />);
    await userEvent.tab();
    await expect.element(radio('M')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(radio('L')).toBeChecked();
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(radio('M')).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(radio('L')).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(radio('M')).toBeChecked();
    await userEvent.keyboard(' ');
    await expect.element(radio('M')).toBeChecked();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['l', 'm', 'l', 'm']);
  });

  it('submits the chosen value', async () => {
    await render(<Sizes />);
    await radio('S').click();
    expect(new FormData(document.querySelector('form') as HTMLFormElement).get('size')).toBe('s');
  });

  it('goes back to the default when the form is reset', async () => {
    await render(<Sizes />);
    await radio('S').click();
    document.querySelector('form')?.reset();
    await expect.element(radio('M')).toBeChecked();
    await expect.element(radio('S')).not.toBeChecked();
  });

  it('holds each waiting dot on the side away from the chosen one', async () => {
    await render(<Sizes />);
    await settled();
    expect(getComputedStyle(dot('S')).translate).toBe('0px 6px');
    expect(getComputedStyle(dot('L')).translate).toBe('0px -6px');
    expect(getComputedStyle(dot('M')).opacity).toBe('1');
  });

  it('passes the dot sideways in a row', async () => {
    await render(<Sizes orientation="horizontal" />);
    await settled();
    expect(getComputedStyle(dot('S')).translate).toBe('6px');
    expect(getComputedStyle(dot('L')).translate).toBe('-6px');
  });
});

it('mirrors Left and Right in a right to left app', async () => {
  await render(
    <LocaleProvider locale="ar">
      <div dir="rtl">
        <Sizes orientation="horizontal" />
      </div>
    </LocaleProvider>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(radio('L')).toBeChecked();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(radio('M')).toBeChecked();
});

it('does not give under the finger when it cannot change', async () => {
  await render(
    <RadioGroup aria-label="Size" disabled>
      <RadioGroupItem value="s" aria-label="S" />
    </RadioGroup>,
  );
  const press = radio('S').click({ force: true, delay: 600 }).then(() => undefined);
  await expect.poll(() => radio('S').element().matches(':active')).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(getComputedStyle(radio('S').element()).scale).toBe('none');
  await press;
});
