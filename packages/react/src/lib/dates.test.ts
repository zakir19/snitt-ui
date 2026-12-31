import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  dayOfWeek,
  daysBetween,
  eachDay,
  formatDay,
  formatDayRange,
  fromDate,
  isDateString,
  orderRange,
  startOfWeek,
  toCalendarDate,
  toDate,
} from './dates.ts';

describe('days as text', () => {
  it('knows a day from something that only looks like one', () => {
    expect(isDateString('2026-02-28')).toBe(true);
    for (const value of ['2026-02-31', '2026-2-3', '10/06/2026', '', null]) expect(isDateString(value)).toBe(false);
    expect(() => toCalendarDate('tomorrow')).toThrow(/for example "2026-06-10"/);
  });

  it('counts across months, years and clock changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(daysBetween('2026-02-27', '2026-03-01')).toBe(2);
    expect(daysBetween('2026-03-01', '2026-02-27')).toBe(-2);
  });

  it('starts the week where the reader does', () => {
    expect(startOfWeek('2026-06-10', 'sv-SE')).toBe('2026-06-08');
    expect(startOfWeek('2026-06-10', 'en-US')).toBe('2026-06-07');
    expect(dayOfWeek('2026-06-08', 'sv-SE')).toBe(0);
  });

  it('lists a range, and turns one that was drawn backwards', () => {
    expect(eachDay({ start: '2026-06-29', end: '2026-07-01' })).toEqual(['2026-06-29', '2026-06-30', '2026-07-01']);
    expect(eachDay({ start: '2026-06-29', end: '2026-06-28' })).toEqual([]);
    expect(orderRange('2026-06-12', '2026-06-10')).toEqual({ start: '2026-06-10', end: '2026-06-12' });
  });

  it('never slides to the day before', () => {
    for (const zone of ['Pacific/Kiritimati', 'America/Los_Angeles', 'Asia/Kolkata']) {
      const previous = process.env.TZ;
      process.env.TZ = zone;
      expect(fromDate(toDate('2026-06-10'))).toBe('2026-06-10');
      expect(formatDay('2026-06-10', 'en-GB')).toBe('10 Jun 2026');
      process.env.TZ = previous;
    }
  });

  it('writes a range once, not twice', () => {
    expect(formatDayRange({ start: '2026-06-10', end: '2026-06-18' }, 'en-GB', { dateStyle: 'long' })).toMatch(/^10\s?–\s?18 June 2026$/);
  });
});
