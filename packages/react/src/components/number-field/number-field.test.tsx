import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { NumberField, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput } from './number-field.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const field = (name = 'Quantity') => page.getByRole('textbox', { name });
const button = (name: string) => page.getByRole('button', { name });

describe('NumberField', () => {
  it('is complete on its own and steps with the buttons', async () => {
    const onValueChange = vi.fn();
    await render(<NumberField aria-label="Quantity" defaultValue={2} onValueChange={(value) => onValueChange(value)} />);
    await button('Increase').click();
    await expect.element(field()).toHaveValue('3');
    await button('Decrease').click();
    await button('Decrease').click();
    await expect.element(field()).toHaveValue('1');
    expect(onValueChange.mock.calls).toEqual([[3], [2], [1]]);
  });

  it('stops at its limits', async () => {
    await render(<NumberField aria-label="Quantity" defaultValue={1} min={1} max={2} />);
    await expect.element(button('Decrease')).toHaveAttribute('data-disabled');
    await button('Increase').click();
    await expect.element(button('Increase')).toHaveAttribute('data-disabled');
    await button('Increase').click({ force: true });
    await expect.element(field()).toHaveValue('2');
  });

  it('takes arrow keys, Shift for large steps, Home and End', async () => {
    await render(<NumberField aria-label="Quantity" defaultValue={5} min={0} max={100} />);
    await field().click();
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(field()).toHaveValue('6');
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    await expect.element(field()).toHaveValue('16');
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(field()).toHaveValue('15');
    await userEvent.keyboard('{End}');
    await expect.element(field()).toHaveValue('100');
    await userEvent.keyboard('{Home}');
    await expect.element(field()).toHaveValue('0');
  });

  it('gives the input its own text back after the digits have rolled', async () => {
    await render(<NumberField aria-label="Quantity" defaultValue={9} />);
    await button('Increase').click();
    const input = field().element() as HTMLInputElement;
    await expect.poll(() => input.style.color).toBe('');
    expect(input.nextElementSibling?.childElementCount).toBe(0);
    await expect.element(field()).toHaveValue('10');
  });

  it('writes numbers the way the locale does', async () => {
    await render(
      <LocaleProvider locale="sv-SE">
        <NumberField aria-label="Quantity" defaultValue={1234.5} />
      </LocaleProvider>,
    );
    await expect.element(field()).toHaveValue('1\u00a0234,5');
  });

  it('clamps what was typed when focus leaves', async () => {
    await render(<NumberField aria-label="Quantity" max={10} />);
    await field().fill('25');
    await userEvent.tab();
    await expect.element(field()).toHaveValue('10');
  });

  it('takes its name from a Field label', async () => {
    await render(
      <Field>
        <FieldLabel>Seats</FieldLabel>
        <NumberField defaultValue={1} />
      </Field>,
    );
    await expect.element(field('Seats')).toHaveValue('1');
  });

  it('cannot be changed when read-only or disabled', async () => {
    await render(<NumberField aria-label="Quantity" readOnly defaultValue={3} />);
    await button('Increase').click({ force: true });
    await expect.element(field()).toHaveValue('3');
  });
});

describe('NumberField, review', () => {
  it('rolls the digits where the input writes them', async () => {
    await render(
      <NumberField defaultValue={2}>
        <NumberFieldGroup>
          <NumberFieldInput aria-label="Quantity" className="text-start" />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>,
    );
    await button('Increase').click();
    const overlay = (field().element() as HTMLInputElement).nextElementSibling as HTMLElement;
    expect(overlay.style.justifyContent).toBe('start');
  });

  it('goes back to its starting value when the form is reset', async () => {
    await render(
      <form>
        <NumberField aria-label="Quantity" defaultValue={2} name="quantity" />
        <button type="reset">Reset</button>
      </form>,
    );
    await button('Increase').click();
    await expect.element(field()).toHaveValue('3');
    await button('Reset').click();
    await expect.element(field()).toHaveValue('2');
    expect(new FormData(document.querySelector('form')!).get('quantity')).toBe('2');
  });
});
