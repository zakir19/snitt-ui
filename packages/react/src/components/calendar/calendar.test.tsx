import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Calendar } from './calendar.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const day = (name: RegExp | string) => page.getByRole('button', { name });
const title = (month: string) => day(`${month}, change month and year`);

describe('Calendar', () => {
  it('turns to the month of a value that is set from outside', async () => {
    const screen = await render(<Calendar aria-label="Day" value="2026-06-10" />);
    await expect.element(page.getByRole('grid', { name: /June 2026/ })).toBeVisible();
    await screen.rerender(<Calendar aria-label="Day" value="2026-09-03" />);
    await expect.element(page.getByRole('grid', { name: /September 2026/ })).toBeVisible();
  });

  it('chooses a day and reports it as plain text', async () => {
    const changed = vi.fn();
    await render(<Calendar aria-label="Delivery" defaultValue="2026-06-10" onValueChange={changed} />);
    await day(/Friday, June 12, 2026/).click();
    expect(changed).toHaveBeenLastCalledWith('2026-06-12');
    await expect.element(page.getByRole('gridcell', { selected: true })).toMatchTextContent('12');
  });

  it('stays with the value of its parent', async () => {
    function Fixed() {
      return <Calendar aria-label="Delivery" value="2026-06-10" onValueChange={() => {}} />;
    }
    await render(<Fixed />);
    await day(/June 12, 2026/).click();
    await expect.element(page.getByRole('gridcell', { selected: true })).toMatchTextContent('10');
  });

  it('reports a range when both ends are set, in order', async () => {
    const changed = vi.fn();
    await render(<Calendar mode="range" aria-label="Stay" defaultMonth="2026-06-01" onValueChange={changed} />);
    await day(/June 18, 2026/).click();
    expect(changed).not.toHaveBeenCalled();
    await day(/June 15, 2026/).click();
    expect(changed).toHaveBeenLastCalledWith({ start: '2026-06-15', end: '2026-06-18' });
  });

  it('collects several days, sorted', async () => {
    const changed = vi.fn();
    await render(<Calendar mode="multiple" aria-label="Shifts" defaultMonth="2026-06-01" onValueChange={changed} />);
    await day(/June 18, 2026/).click();
    await day(/June 3, 2026/).click();
    expect(changed).toHaveBeenLastCalledWith(['2026-06-03', '2026-06-18']);
    await day(/June 18, 2026/).click();
    expect(changed).toHaveBeenLastCalledWith(['2026-06-03']);
  });

  it('moves by day, week, month and year from the keyboard', async () => {
    const changed = vi.fn();
    await render(<Calendar aria-label="Delivery" autoFocus defaultValue="2026-06-10" onValueChange={changed} />);
    await expect.element(day(/June 10, 2026/)).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    expect(changed).toHaveBeenLastCalledWith('2026-06-18');
    await userEvent.keyboard('{Home}');
    await expect.element(day(/June 1, 2026/)).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(day(/June 30, 2026/)).toHaveFocus();
    await userEvent.keyboard('{PageDown}');
    await expect.element(title('July 2026')).toBeVisible();
    await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
    await expect.element(title('July 2027')).toBeVisible();
    await userEvent.keyboard('{ArrowLeft} ');
    expect(changed).toHaveBeenLastCalledWith('2027-07-29');
  });

  it('pages with the arrows and says which month it is', async () => {
    const month = vi.fn();
    await render(<Calendar aria-label="Delivery" defaultMonth="2026-06-10" onMonthChange={month} />);
    expect(month).not.toHaveBeenCalled();
    await page.getByRole('button', { name: 'Next' }).first().click();
    await expect.element(title('July 2026')).toBeVisible();
    expect(month).toHaveBeenLastCalledWith('2026-07-01');
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect.element(title('June 2026')).toBeVisible();
  });

  it('jumps to a year and a month from the heading', async () => {
    await render(<Calendar aria-label="Delivery" defaultValue="2026-06-10" />);
    await title('June 2026').click();
    await expect.element(title('June 2026')).toHaveAttribute('aria-expanded', 'true');
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('option', { name: '2019' }).click();
    await page.getByRole('option', { name: 'Feb' }).click();
    await expect.element(title('February 2019')).toBeVisible();
    await expect.element(title('February 2019')).toHaveFocus();
    await expect.element(page.getByRole('listbox', { name: 'Year' })).not.toBeInTheDocument();
  });

  it('closes the month list with Escape, and only that', async () => {
    const escaped = vi.fn();
    await render(
      <div onKeyDown={(event) => event.key === 'Escape' && escaped()}>
        <Calendar aria-label="Delivery" defaultValue="2026-06-10" />
      </div>,
    );
    await title('June 2026').click();
    await expect.element(page.getByRole('option', { name: 'Jun' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{Escape}');
    await expect.element(page.getByRole('listbox', { name: 'Month' })).not.toBeInTheDocument();
    await expect.element(title('June 2026')).toHaveFocus();
    expect(escaped).not.toHaveBeenCalled();
  });

  it('turns off days outside min and max, and keeps taken days reachable', async () => {
    const changed = vi.fn();
    await render(
      <Calendar
        aria-label="Delivery"
        defaultMonth="2026-06-10"
        min="2026-06-05"
        max="2026-06-20"
        isUnavailable={(date) => date === '2026-06-12'}
        onValueChange={changed}
      />,
    );
    await expect.element(day(/June 4, 2026/)).toHaveAttribute('aria-disabled', 'true');
    await expect.element(day(/June 12, 2026/)).toHaveAttribute('aria-disabled', 'true');
    await day(/June 12, 2026/).click({ force: true });
    expect(changed).not.toHaveBeenCalled();
    await expect.element(page.getByRole('button', { name: 'Previous' })).toBeDisabled();
  });

  it('selects and shows a quick pick', async () => {
    const changed = vi.fn();
    function Period() {
      const [value, setValue] = useState<{ start: string; end: string } | null>(null);
      return (
        <Calendar
          mode="range"
          aria-label="Period"
          defaultMonth="2026-06-01"
          value={value}
          onValueChange={(next) => {
            changed(next);
            setValue(next);
          }}
          presets={[{ label: 'March', value: { start: '2026-03-01', end: '2026-03-31' } }]}
        />
      );
    }
    await render(<Period />);
    await day('March').click();
    expect(changed).toHaveBeenLastCalledWith({ start: '2026-03-01', end: '2026-03-31' });
    await expect.element(title('March 2026')).toBeVisible();
    await expect.element(day('March')).toHaveAttribute('aria-pressed', 'true');
  });

  it('takes the week start and the calendar from the locale', async () => {
    await render(
      <LocaleProvider locale="sv-SE">
        <Calendar aria-label="Leverans" defaultValue="2026-06-10" weekNumbers />
      </LocaleProvider>,
    );
    const first = document.querySelector('[data-slot="calendar-weekdays"] span');
    expect(first?.textContent?.toLowerCase()).toContain('mån');
    const weeks = [...document.querySelectorAll('[data-slot="calendar-week"]')].map((node) => node.textContent);
    expect(weeks).toEqual(['23', '24', '25', '26', '27', '28']);
  });

  it('stays on the month you are in when you choose in it', async () => {
    await render(
      <Calendar mode="multiple" aria-label="Shifts" defaultValue={['2026-06-08', '2026-07-02']} defaultMonth="2026-07-01" />,
    );
    await day(/July 2, 2026/).click();
    await expect.element(page.getByRole('gridcell', { selected: true })).not.toBeInTheDocument();
    await expect.element(title('July 2026')).toBeVisible();
  });

  it('stays on the first month of a range that was chosen backwards', async () => {
    await render(<Calendar mode="range" aria-label="Stay" defaultMonth="2026-07-01" />);
    await day(/July 3, 2026/).click();
    await page.getByRole('button', { name: 'Previous' }).click();
    await day(/June 29, 2026/).click();
    await expect.element(page.getByRole('gridcell', { selected: true }).first()).toBeInTheDocument();
    await expect.element(title('June 2026')).toBeVisible();
  });

  it('puts the month picked from a heading under that heading, with two months', async () => {
    await render(<Calendar aria-label="Delivery" months={2} defaultMonth="2026-06-10" />);
    const pick = async (from: string, name: string) => {
      await title(from).click();
      await page.getByRole('option', { name, exact: true }).click();
    };
    const titles = () => [...document.querySelectorAll('[data-slot="calendar-title-text"]')].map((node) => node.textContent);
    await pick('July 2026', 'Sep');
    await expect.poll(titles).toEqual(['August 2026', 'September 2026']);
    await pick('August 2026', 'Sep');
    await expect.poll(titles).toEqual(['September 2026', 'October 2026']);
    await pick('September 2026', 'Jan');
    await expect.poll(titles).toEqual(['January 2026', 'February 2026']);
    await title('February 2026').click();
    await expect.element(page.getByRole('option', { name: 'Feb', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('option', { name: '2027' }).click();
    await page.getByRole('option', { name: 'Feb', exact: true }).click();
    await expect.poll(titles).toEqual(['January 2027', 'February 2027']);
  });

  it('keeps a long year on one line', async () => {
    await render(
      <LocaleProvider locale="th-TH">
        <Calendar aria-label="Delivery" defaultValue="2026-06-10" />
      </LocaleProvider>,
    );
    await page.getByRole('button', { name: /2569/ }).first().click();
    const year = page.getByRole('option', { name: /2569/ });
    await expect.element(year).toBeVisible();
    expect(year.element().getBoundingClientRect().height).toBeLessThan(40);
  });

  it('can be turned off and made read only', async () => {
    const changed = vi.fn();
    await render(<Calendar aria-label="Delivery" defaultValue="2026-06-10" readOnly onValueChange={changed} />);
    await day(/June 12, 2026/).click({ force: true });
    expect(changed).not.toHaveBeenCalled();
  });
});
