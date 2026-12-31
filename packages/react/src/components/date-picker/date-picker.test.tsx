import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import type { DateRange } from '../../lib/dates.ts';
import { Dialog, DialogContent, DialogTitle } from '../dialog/dialog.tsx';
import { Field, FieldError, FieldLabel } from '../field/field.tsx';
import { DatePicker, DatePickerButton, DateRangePicker, DateRangePickerButton } from './date-picker.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const day = (name: RegExp) => page.getByRole('button', { name }).first();
const dialog = () => page.getByRole('dialog');
const part = (name: RegExp) => page.getByRole('spinbutton', { name });
const hidden = () => document.querySelector<HTMLInputElement>('[data-slot="date-picker-input"]')!;
const inForm = (name: string) => new FormData(document.querySelector('form')!).get(name);

describe('DatePicker', () => {
  it('opens on the chosen day, picks another and returns focus to the button', async () => {
    const changed = vi.fn();
    await render(<DatePicker aria-label="Delivery day" defaultValue="2026-06-18" onValueChange={changed} />);
    const open = page.getByRole('button', { name: 'Change the date, June 18, 2026' });
    await open.click();
    await expect.element(dialog()).toBeVisible();
    await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toContain('June 18, 2026');
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(changed).toHaveBeenLastCalledWith('2026-06-19');
    await expect.element(dialog()).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Change the date, June 19, 2026' })).toHaveFocus();
  });

  it('reports a typed day once its year has four digits', async () => {
    const changed = vi.fn();
    await render(<DatePicker aria-label="Delivery day" defaultValue="2026-06-18" onValueChange={changed} />);
    await part(/^year/i).click();
    await userEvent.keyboard('2027');
    await expect.poll(() => changed.mock.calls).toEqual([['2027-06-18']]);
  });

  it('closes with Escape without changing, and can be cleared', async () => {
    const changed = vi.fn();
    await render(<DatePicker aria-label="Delivery day" defaultValue="2026-06-18" onValueChange={changed} />);
    await page.getByRole('button', { name: /Change the date/ }).click();
    await expect.element(dialog()).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog()).not.toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();
    await page.getByRole('button', { name: /Change the date/ }).click();
    await page.getByRole('button', { name: 'Clear' }).click();
    expect(changed).toHaveBeenLastCalledWith(null);
    await expect.element(page.getByRole('button', { name: 'Open calendar' })).toBeInTheDocument();
  });

  it('sends the typed day, and says why a day is off', async () => {
    await render(
      <form>
        <Field name="pickup">
          <FieldLabel>Pickup day</FieldLabel>
          <DatePicker min="2026-06-15" defaultValue="2026-06-18" />
          <FieldError />
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    expect(inForm('pickup')).toBe('2026-06-18');
    await part(/day,/).click();
    await userEvent.keyboard('02');
    expect(inForm('pickup')).toBe('2026-06-02');
    expect(hidden).toBeDefined();
    const input = document.querySelector<HTMLInputElement>('input[name="pickup"]')!;
    expect(input.validationMessage).toBe('Choose June 15, 2026 or a later day.');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => inForm('pickup')).toBe('2026-06-18');
  });

  it('works from the keyboard inside a dialog, and Escape closes only the calendar', async () => {
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Plan delivery</DialogTitle>
          <DatePicker aria-label="Delivery day" defaultValue="2026-06-18" />
        </DialogContent>
      </Dialog>,
    );
    const button = page.getByRole('button', { name: /Change the date/ });
    button.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toContain('June 18, 2026');
    await userEvent.keyboard('{Escape}');
    await expect.element(button).toHaveFocus();
    await expect.element(page.getByRole('dialog', { name: 'Plan delivery' })).toBeInTheDocument();
  });

  it('closes when the day that is already chosen is picked again', async () => {
    const changed = vi.fn();
    await render(<DatePicker aria-label="Delivery day" defaultValue="2026-06-18" onValueChange={changed} />);
    await page.getByRole('button', { name: /Change the date/ }).click();
    await expect.element(dialog()).toBeVisible();
    await page.getByRole('button', { name: /^Thursday, June 18, 2026/ }).click();
    await expect.element(dialog()).not.toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();
  });

  it('turns the calendar button off inside a disabled field', async () => {
    await render(
      <Field disabled>
        <FieldLabel>Return by</FieldLabel>
        <DatePicker defaultValue="2026-06-18" />
      </Field>,
    );
    await expect.element(page.getByRole('button', { name: /Change the date/ })).toBeDisabled();
  });

  it('can be disabled and read only', async () => {
    await render(
      <>
        <DatePicker aria-label="One" disabled />
        <DatePicker aria-label="Two" readOnly defaultValue="2026-06-18" />
      </>,
    );
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="date-picker-trigger"]')];
    expect(buttons.map((button) => button.disabled)).toEqual([true, true]);
  });
});

describe('DateRangePicker', () => {
  const ends = () => [inForm('from'), inForm('to')];

  it('takes both ends from the calendar and writes them into the fields', async () => {
    const changed = vi.fn();
    await render(
      <form>
        <DateRangePicker aria-label="Holiday" startName="from" endName="to" defaultMonth="2026-06-01" onValueChange={changed} />
      </form>,
    );
    await expect.element(page.getByRole('group', { name: 'Holiday' })).toBeInTheDocument();
    await page.getByRole('button', { name: 'Open calendar' }).click();
    await expect.element(dialog()).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    await day(/June 8, 2026/).click();
    expect(changed).not.toHaveBeenCalled();
    await day(/June 12, 2026/).click();
    expect(changed).toHaveBeenLastCalledWith({ start: '2026-06-08', end: '2026-06-12' });
    await expect.element(dialog()).not.toBeInTheDocument();
    expect(ends()).toEqual(['2026-06-08', '2026-06-12']);
  });

  it('refuses a backwards or half range, and says why', async () => {
    await render(
      <form>
        <Field>
          <FieldLabel>Holiday</FieldLabel>
          <DateRangePicker defaultValue={{ start: '2026-06-22', end: '2026-07-08' }} />
          <FieldError />
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    await expect.element(page.getByRole('group', { name: 'Holiday' })).toBeInTheDocument();
    await part(/month,.*Start date/).click();
    await userEvent.keyboard('08');
    expect(hidden().value).toBe('');
    expect(hidden().validationMessage).toBe('The end date is before the start date. Change one of them.');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => hidden().value).toBe('2026-06-22/2026-07-08');
  });

  it('can be controlled from outside', async () => {
    function Controlled() {
      const [value, setValue] = useState<DateRange | null>(null);
      return (
        <form>
          <DateRangePicker aria-label="Holiday" startName="from" endName="to" value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue({ start: '2026-08-01', end: '2026-08-03' })}>
            August
          </button>
        </form>
      );
    }
    await render(<Controlled />);
    await page.getByRole('button', { name: 'August' }).click();
    await expect.poll(ends).toEqual(['2026-08-01', '2026-08-03']);
  });
});

describe('Buttons', () => {
  it('names itself by the field and what it holds', async () => {
    await render(
      <Field>
        <FieldLabel>Invoice date</FieldLabel>
        <DatePickerButton defaultMonth="2026-06-01" />
      </Field>,
    );
    const button = page.getByRole('button', { name: 'Invoice date Pick a date' });
    await button.click();
    await day(/June 9, 2026/).click();
    await expect.element(page.getByRole('button', { name: 'Invoice date Jun 9, 2026' })).toBeInTheDocument();
  });

  it('shows the name of a quick pick and sends both ends', async () => {
    await render(
      <form>
        <DateRangePickerButton
          aria-label="Period"
          startName="from"
          endName="to"
          defaultMonth="2026-06-01"
          presets={[{ label: 'First week', value: { start: '2026-06-01', end: '2026-06-07' } }]}
        />
      </form>,
    );
    await page.getByRole('button', { name: 'Period, Pick dates' }).click();
    await page.getByRole('button', { name: 'First week' }).click();
    await expect.element(page.getByRole('button', { name: 'Period, First week' })).toBeInTheDocument();
    expect([inForm('from'), inForm('to')]).toEqual(['2026-06-01', '2026-06-07']);
  });

  it('can still be reached when read only, and does not open', async () => {
    await render(<DatePickerButton aria-label="Day" readOnly defaultValue="2026-06-18" />);
    const button = page.getByRole('button', { name: 'Day, Jun 18, 2026' });
    await userEvent.tab();
    await expect.element(button).toHaveFocus();
    await expect.element(button).toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('{Enter}');
    await button.click({ force: true });
    await expect.element(dialog()).not.toBeInTheDocument();
  });

  it('opens a drawer with a title on a phone', async () => {
    await page.viewport(375, 700);
    await render(<DatePickerButton aria-label="Day" defaultValue="2026-06-18" />);
    await page.getByRole('button', { name: 'Day, Jun 18, 2026' }).click();
    await expect.element(page.getByRole('dialog', { name: 'Choose a date' })).toBeVisible();
    await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toContain('June 18, 2026');
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog()).not.toBeInTheDocument();
    await page.viewport(1024, 768);
  });
});
