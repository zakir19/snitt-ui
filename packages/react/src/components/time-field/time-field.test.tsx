import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { TimeField, TimePicker } from './time-field.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const types = (slot: string) =>
  [...document.querySelectorAll(`[data-slot="${slot}-parts"] > [role="spinbutton"]`)].map((node) =>
    node.getAttribute('data-type'),
  );
const hidden = (slot = 'time-field') => document.querySelector<HTMLInputElement>(`[data-slot="${slot}-input"]`)!;
const part = (name: string) => page.getByRole('spinbutton', { name: new RegExp(`^${name}`, 'i') });
const trigger = page.getByRole('button', { name: 'Choose a time' });
const option = (name: string) => page.getByRole('option', { name, exact: true });

describe('TimeField', () => {
  it('follows the locale for a 12 or 24 hour clock', async () => {
    await render(<TimeField aria-label="At" defaultValue="15:45" />);
    expect(types('time-field')).toEqual(['hour', 'minute', 'dayPeriod']);
  });

  it('has no AM and PM in Swedish', async () => {
    await render(
      <LocaleProvider locale="sv-SE">
        <TimeField aria-label="At" defaultValue="15:45" />
      </LocaleProvider>,
    );
    expect(types('time-field')).toEqual(['hour', 'minute']);
  });

  it('takes typing and reports 24 hour text', async () => {
    const onValueChange = vi.fn();
    await render(<TimeField aria-label="At" onValueChange={onValueChange} />);
    await part('hour').click();
    await userEvent.keyboard('3');
    await userEvent.keyboard('45p');
    await expect.poll(() => onValueChange.mock.calls.at(-1)?.[0]).toBe('15:45');
    expect(hidden().value).toBe('15:45');
  });

  it('steps the minutes by the step, over the hour too', async () => {
    const onValueChange = vi.fn();
    await render(<TimeField aria-label="At" defaultValue="10:50" step={15} onValueChange={onValueChange} />);
    await part('minute').click();
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith('11:00');
    await userEvent.keyboard('{ArrowDown}');
    expect(onValueChange).toHaveBeenLastCalledWith('10:45');
  });

  it('is marked wrong outside its limits once left', async () => {
    await render(
      <>
        <TimeField aria-label="At" defaultValue="09:00" min="10:00" />
        <button>Next</button>
      </>,
    );
    const box = document.querySelector('[data-slot="time-field"]')!;
    expect(box.hasAttribute('data-invalid')).toBe(true);
    await part('hour').click();
    expect(box.hasAttribute('data-invalid')).toBe(false);
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(() => box.hasAttribute('data-invalid')).toBe(true);
    expect(hidden().validity.rangeUnderflow).toBe(true);
  });
});

describe('TimePicker', () => {
  it('lists the times between min and max, chooses one, closes and returns focus', async () => {
    const onValueChange = vi.fn();
    await render(
      <TimePicker aria-label="At" min="10:00" max="11:00" step={30} hourCycle={24} onValueChange={onValueChange} />,
    );
    await trigger.click();
    await expect.element(option('10:00')).toHaveFocus();
    await expect.poll(() => page.getByRole('option').elements().length).toBe(3);
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
    await option('10:30').click();
    expect(onValueChange).toHaveBeenLastCalledWith('10:30');
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
    expect(hidden('time-picker').value).toBe('10:30');
  });

  it('works from the keyboard, opens at the chosen time and closes with Escape', async () => {
    const onValueChange = vi.fn();
    await render(<TimePicker aria-label="At" defaultValue="12:00" hourCycle={24} onValueChange={onValueChange} />);
    trigger.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(option('12:00')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('12:30');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('listbox')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  it('cannot choose a booked time and cannot open when read only', async () => {
    const onValueChange = vi.fn();
    await render(
      <>
        <TimePicker aria-label="At" min="10:00" max="11:00" hourCycle={24} isTimeUnavailable={(time) => time === '10:30'} onValueChange={onValueChange} />
      </>,
    );
    await trigger.click();
    await expect.element(option('10:30')).toHaveAttribute('aria-disabled', 'true');
    await option('10:30').click({ force: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('turns the list button off inside a disabled field', async () => {
    await render(
      <Field disabled>
        <FieldLabel>Lunch cover</FieldLabel>
        <TimePicker defaultValue="12:00" />
      </Field>,
    );
    await expect.element(trigger).toBeDisabled();
  });

  it('closes when the time that is already chosen is picked again', async () => {
    await render(<TimePicker aria-label="At" defaultValue="12:00" hourCycle={24} />);
    trigger.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(option('12:00')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
    await trigger.click();
    await option('12:00').click();
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
  });

  it('keeps the button off when read only', async () => {
    await render(<TimePicker aria-label="At" readOnly defaultValue="10:00" />);
    await expect.element(trigger).toBeDisabled();
  });
});
