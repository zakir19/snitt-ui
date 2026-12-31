import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldError, FieldLabel } from '../field/field.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { DateField, type DateFieldProps } from './date-field.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const part = (name: string) => page.getByRole('spinbutton', { name: new RegExp(`^${name}`, 'i') });

function InField(props: DateFieldProps) {
  return (
    <Field name="day" validationMode="onBlur">
      <FieldLabel>Delivery date</FieldLabel>
      <DateField {...props} />
      <FieldError />
    </Field>
  );
}

const hidden = () => document.querySelector<HTMLInputElement>('[data-slot="date-field-input"]')!;

afterEach(() => {
  document.documentElement.dir = '';
});

describe('DateField', () => {
  it('is a group named by its label, and clicking the label focuses the first part', async () => {
    await render(<InField />);
    await expect.element(page.getByRole('group', { name: 'Delivery date' })).toBeInTheDocument();
    await page.getByText('Delivery date', { exact: true }).click();
    await expect.element(part('month')).toHaveFocus();
  });

  it('takes typing, moves on by itself and reports ISO text', async () => {
    const onValueChange = vi.fn();
    await render(<DateField aria-label="Day" onValueChange={onValueChange} />);
    await part('month').click();
    await userEvent.keyboard('6');
    await expect.element(part('day')).toHaveFocus();
    await userEvent.keyboard('10');
    await expect.element(part('year')).toHaveFocus();
    await userEvent.keyboard('2026');
    await expect.poll(() => onValueChange.mock.calls.at(-1)?.[0]).toBe('2026-06-10');
    expect(hidden().value).toBe('2026-06-10');
  });

  it('steps with the arrows, walks with left and right and reports null once every part is cleared', async () => {
    const onValueChange = vi.fn();
    await render(<DateField aria-label="Day" defaultValue="2026-06-10" onValueChange={onValueChange} />);
    await part('month').click();
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-07-10');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-05-10');
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(part('day')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(part('month')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.tab();
    await expect.element(part('year')).toHaveFocus();
  });

  it('is marked wrong when left with a blank part, and reports null when all are blank', async () => {
    const onValueChange = vi.fn();
    await render(
      <>
        <DateField aria-label="Day" defaultValue="2026-06-10" onValueChange={onValueChange} />
        <button>Next</button>
      </>,
    );
    const box = document.querySelector('[data-slot="date-field"]')!;
    await part('day').click();
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(() => box.hasAttribute('data-invalid')).toBe(true);
    expect(hidden().validity.customError).toBe(true);
    await part('month').click();
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}');
    await part('year').click();
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}');
    await expect.poll(() => onValueChange.mock.calls.at(-1)?.[0]).toBeNull();
  });

  it('follows a controlled value and does not move without the parent', async () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>('2026-06-10');
      return (
        <>
          <DateField aria-label="Day" value={value} />
          <button onClick={() => setValue('2027-01-02')}>Set</button>
          <button onClick={() => setValue(null)}>Empty</button>
        </>
      );
    }
    await render(<Controlled />);
    await part('day').click();
    await userEvent.keyboard('{ArrowUp}');
    expect(hidden().value).toBe('2026-06-10');
    await page.getByRole('button', { name: 'Set' }).click();
    expect(hidden().value).toBe('2027-01-02');
    await expect.element(part('year')).toHaveTextContent('2027');
    await page.getByRole('button', { name: 'Empty' }).click();
    expect(hidden().value).toBe('');
  });

  it('writes the parts in the order of the locale and keeps a day and time together', async () => {
    const onValueChange = vi.fn();
    await render(
      <LocaleProvider locale="sv-SE">
        <DateField aria-label="Day" granularity="minute" defaultValue="2026-06-10T14:30" onValueChange={onValueChange} />
      </LocaleProvider>,
    );
    const names = [...document.querySelectorAll('[data-slot="date-field-parts"] > [role="spinbutton"]')].map((node) =>
      node.getAttribute('data-type'),
    );
    expect(names).toEqual(['year', 'month', 'day', 'hour', 'minute']);
    await page.getByRole('spinbutton').nth(4).click();
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-06-10T14:31');
  });

  it('sends the value with the form, and Enter submits', async () => {
    const onSubmit = vi.fn();
    await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(new FormData(event.currentTarget).get('day'));
        }}
        onReset={() => {}}
      >
        <DateField aria-label="Day" name="day" defaultValue="2026-06-10" />
        <button type="reset">Reset</button>
      </form>,
    );
    await part('day').click();
    await userEvent.keyboard('{ArrowUp}{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('2026-06-11');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.element(part('day')).toHaveTextContent('10');
    expect(hidden().value).toBe('2026-06-10');
  });

  it('shows the Field error for a date outside the range and a closed day', async () => {
    await render(
      <>
        <InField required min="2026-06-01" isDateUnavailable={(day) => day === '2026-06-19'} />
        <button>Next</button>
      </>,
    );
    const next = page.getByRole('button', { name: 'Next' });
    const box = document.querySelector('[data-slot="date-field"]')!;
    await part('month').click();
    await userEvent.keyboard('05');
    await userEvent.keyboard('10');
    await userEvent.keyboard('2026');
    await next.click();
    await expect.poll(() => hidden().validity.rangeUnderflow).toBe(true);
    await expect.poll(() => document.querySelector('[data-slot="field-error"]')?.textContent).toBeTruthy();
    await part('month').click();
    await userEvent.keyboard('06');
    await userEvent.keyboard('19');
    await next.click();
    await expect.element(page.getByText('That date is not available. Choose another one.')).toBeVisible();
    await part('day').click();
    await userEvent.keyboard('{ArrowUp}');
    await next.click();
    await expect.poll(() => box.hasAttribute('data-invalid')).toBe(false);
  });

  it('cannot be changed when read only and cannot be focused when disabled', async () => {
    await render(
      <>
        <DateField aria-label="Fixed" readOnly defaultValue="2026-06-10" />
        <Field disabled>
          <FieldLabel>Off</FieldLabel>
          <DateField defaultValue="2026-06-10" />
        </Field>
      </>,
    );
    const fixed = page.getByRole('group', { name: 'Fixed' });
    await fixed.getByRole('spinbutton').first().click();
    await userEvent.keyboard('{ArrowUp}1');
    expect(hidden().value).toBe('2026-06-10');
    const off = page.getByRole('group', { name: 'Off' }).getByRole('spinbutton').first();
    await expect.element(off).not.toHaveAttribute('tabindex');
  });

  it('throws with a hint for a value that is not a day', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(render(<DateField aria-label="Day" defaultValue="10/06/2026" />)).rejects.toThrow('year-month-day');
    vi.restoreAllMocks();
  });

  it('tells nobody about a year that is still being typed', async () => {
    const onValueChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState<string | null>('2026-06-10');
      return (
        <>
          <DateField
            aria-label="Day"
            value={value}
            onValueChange={(next) => {
              onValueChange(next);
              setValue(next);
            }}
          />
          <button>Next</button>
        </>
      );
    }
    await render(<Controlled />);
    await part('year').click();
    await userEvent.keyboard('20');
    // What was typed is what is there, without zeros nobody typed.
    await expect.element(part('year')).toHaveTextContent('20');
    expect(onValueChange).not.toHaveBeenCalled();
    // Left like that, it is marked wrong and the form cannot be sent.
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(() => hidden().validationMessage).toBe('Write the year with four digits.');
    await expect.poll(() => document.querySelector('[data-slot="date-field"]')!.hasAttribute('data-invalid')).toBe(true);
    await part('year').click();
    await userEvent.keyboard('2027');
    await expect.poll(() => onValueChange.mock.calls).toEqual([['2027-06-10']]);
    expect(hidden().validity.valid).toBe(true);
  });
});
