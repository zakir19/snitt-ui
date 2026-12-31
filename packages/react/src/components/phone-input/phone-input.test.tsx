import { Form } from '@base-ui/react/form';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldError, FieldLabel } from '../field/field.tsx';
import { COUNTRIES, countryOf, formatNational, formatPhoneNumber, readPhone } from './countries.ts';
import { PhoneInput, type PhoneInputProps } from './phone-input.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const sweden = COUNTRIES.get('SE')!;

function Example(props: PhoneInputProps) {
  return (
    <Field>
      <FieldLabel>Phone</FieldLabel>
      <PhoneInput defaultCountry="SE" {...props} />
    </Field>
  );
}

const field = () => page.getByRole('textbox', { name: 'Phone' });
const element = () => field().element() as HTMLInputElement;
const country = () => page.getByRole('combobox', { name: /Country code/ });
const caret = (at: number): void => {
  element().focus();
  element().setSelectionRange(at, at);
};

describe('the country list', () => {
  it('has every entry, with a code', () => {
    expect(COUNTRIES.size).toBeGreaterThan(230);
    expect([...COUNTRIES.values()].every((entry) => entry.dial)).toBe(true);
    expect(COUNTRIES.get('SE')).toEqual({ iso: 'SE', dial: '46', trunk: '0', groups: [2, 3, 2, 2] });
    expect(COUNTRIES.get('US')!.groups).toEqual([]);
  });

  it('finds the country of a number', () => {
    expect(countryOf('4670')?.iso).toBe('SE');
    expect(countryOf('358')?.iso).toBe('FI');
    expect(countryOf('14155550123')?.iso).toBe('US');
    expect(countryOf('14165550123')?.iso).toBe('CA');
    expect(countryOf('77011234567')?.iso).toBe('KZ');
    expect(countryOf('44', 'JE')?.iso).toBe('JE');
    expect(countryOf('4')).toBeUndefined();
  });

  it('reads what people paste', () => {
    for (const text of ['+46 70 123 45 67', '0046701234567', '+46 (0) 70-123 45 67', 'tel:+46701234567', '070 123 45 67', '070 123 45 67 ext. 12', '+46 070 123 45 67']) {
      expect(readPhone(text, sweden).value, text).toBe('+46701234567');
    }
    expect(readPhone('٠٧٠١٢٣٤٥٦٧', sweden).value).toBe('+46701234567');
    expect(readPhone('', sweden).value).toBe('');
    expect(readPhone('+', sweden)).toMatchObject({ text: '+', value: '' });
    expect(readPhone('abc', sweden).text).toBe('');
    expect(readPhone('1'.repeat(40), sweden).value.length).toBeLessThanOrEqual(16);
  });

  it('spaces numbers', () => {
    expect(formatNational('0701234567', sweden)).toBe('070 123 45 67');
    expect(formatNational('4155550123', COUNTRIES.get('US')!)).toBe('(415) 555-0123');
    expect(formatNational('415', COUNTRIES.get('US')!)).toBe('415');
    expect(formatPhoneNumber('+46701234567')).toBe('+46 70 123 45 67');
  });
});

describe('PhoneInput', () => {
  it('spaces while you type and reports E.164', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={onValueChange} />);
    await field().click();
    await userEvent.keyboard('0701234567');
    await expect.element(field()).toHaveValue('070 123 45 67');
    expect(onValueChange).toHaveBeenLastCalledWith('+46701234567');
    await expect.element(field()).toHaveAttribute('type', 'tel');
    await expect.element(field()).toHaveAttribute('autocomplete', 'tel');
  });

  it('keeps the caret where it is', async () => {
    await render(<Example defaultValue="+46701234567" />);
    await expect.element(field()).toHaveValue('70 123 45 67');
    caret(2);
    await userEvent.keyboard('9');
    await expect.element(field()).toHaveValue('70 912 34 56 7');
    expect(element().selectionStart).toBe(4);
  });

  it('deletes the digit beside a space, both ways', async () => {
    await render(<Example defaultValue="+46701234567" />);
    caret(3);
    await userEvent.keyboard('{Backspace}');
    await expect.element(field()).toHaveValue('71 234 56 7');
    expect(element().selectionStart).toBe(1);
    caret(2);
    await userEvent.keyboard('{Delete}');
    await expect.element(field()).toHaveValue('71 345 67');
    expect(element().selectionStart).toBe(2);
  });

  it('takes the country from a typed code, and says so', async () => {
    const onCountryChange = vi.fn();
    const onValueChange = vi.fn();
    await render(<Example onCountryChange={onCountryChange} onValueChange={onValueChange} />);
    await field().click();
    await userEvent.keyboard('+4');
    await expect.element(field()).toHaveValue('+4');
    await userEvent.keyboard('7');
    await expect.element(field()).toHaveValue('');
    expect(onCountryChange).toHaveBeenLastCalledWith('NO');
    await userEvent.keyboard('91234567');
    await expect.element(field()).toHaveValue('912 34 567');
    expect(onValueChange).toHaveBeenLastCalledWith('+4791234567');
    await expect.element(country()).toHaveAccessibleName('Country code: Norway +47');
    await expect.poll(() => document.querySelector('[data-snitt-announcer="polite"]')?.textContent).toContain('Norway');
  });

  it('reads a number pasted over another', async () => {
    const onValueChange = vi.fn();
    await render(<Example defaultValue="+46701234567" onValueChange={onValueChange} />);
    caret(3);
    const data = new DataTransfer();
    data.setData('text', '+1 (416) 555-0123');
    element().dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    await expect.element(field()).toHaveValue('(416) 555-0123');
    expect(onValueChange).toHaveBeenLastCalledWith('+14165550123');
    await expect.element(country()).toHaveAccessibleName('Country code: Canada +1');
  });

  it('searches countries by name and code, and moves on to the number', async () => {
    const onValueChange = vi.fn();
    await render(<Example defaultValue="+46701234567" onValueChange={onValueChange} />);
    await country().click();
    const search = page.getByRole('combobox', { name: 'Search countries' });
    await expect.element(search).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    await search.fill('+358');
    await expect.element(page.getByRole('option', { name: /Finland/ })).toBeVisible();
    await search.fill('denm');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('+45701234567');
    await expect.element(field()).toHaveFocus();
    await country().click();
    await userEvent.keyboard('zzzz');
    await expect.element(page.getByText('No country matches.')).toBeVisible();
    await userEvent.keyboard('{Escape}{Escape}');
    await expect.element(country()).toHaveFocus();
  });

  it('works controlled, also when the parent says no', async () => {
    function Controlled() {
      const [value, setValue] = useState('+4791234567');
      return (
        <>
          <Example value={value} onValueChange={(next) => next.length < 12 && setValue(next)} />
          <button type="button" onClick={() => setValue('+4520123456')}>
            Danish
          </button>
        </>
      );
    }
    await render(<Controlled />);
    await expect.element(field()).toHaveValue('912 34 567');
    await field().click();
    await userEvent.keyboard('{End}8');
    await expect.element(field()).toHaveValue('912 34 567');
    await page.getByRole('button', { name: 'Danish' }).click();
    await expect.element(field()).toHaveValue('20 12 34 56');
    await expect.element(country()).toHaveAccessibleName('Country code: Denmark +45');
  });

  it('sends E.164 with a form, is required and resets', async () => {
    await render(
      <Form aria-label="Contact">
        <Field name="phone">
          <FieldLabel>Phone</FieldLabel>
          <PhoneInput defaultCountry="SE" required />
          <FieldError match="valueMissing">Enter a number.</FieldError>
        </Field>
        <button type="submit">Save</button>
        <button type="reset">Start over</button>
      </Form>,
    );
    const form = page.getByRole('form').element() as HTMLFormElement;
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.element(page.getByText('Enter a number.')).toBeVisible();
    await field().fill('070 123 45 67');
    expect(new FormData(form).getAll('phone')).toEqual(['+46701234567']);
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect.element(field()).toHaveValue('');
  });

  it('cannot be changed when disabled or read only', async () => {
    const screen = await render(<Example disabled />);
    await expect.element(field()).toBeDisabled();
    await expect.element(country()).toBeDisabled();
    await screen.unmount();
    await render(<Example readOnly defaultValue="+46701234567" />);
    await expect.element(field()).toHaveAttribute('readonly');
    await country().click();
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
  });
});
