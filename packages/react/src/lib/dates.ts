/**
 * Calendar days as plain text. A day has no time and no time zone, so it is
 * written the way ISO 8601 writes it, `2026-06-10`, and never as a `Date`,
 * which is a moment and turns into the day before for half the world.
 *
 * These strings sort correctly, go into forms, JSON and databases as they are,
 * and compare with `<` and `===`.
 */
import {
  getDayOfWeek,
  getLocalTimeZone,
  parseDate,
  parseTime,
  startOfWeek as startOfCalendarWeek,
  today as todayInZone,
  type CalendarDate,
  type Time,
} from '@internationalized/date';
import { dateFormat } from './intl.ts';

/** A day: `2026-06-10`. */
export type DateString = string;
/** A time of day: `14:30`, or `14:30:15`. */
export type TimeString = string;
/** A day and a time without a zone: `2026-06-10T14:30`. */
export type DateTimeString = string;

/** Both ends are included. */
export interface DateRange {
  start: DateString;
  end: DateString;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function isDateString(value: unknown): value is DateString {
  if (typeof value !== 'string' || !DAY.test(value)) return false;
  try {
    // 31 February has the right shape and is still not a day.
    return parseDate(value).toString() === value;
  } catch {
    return false;
  }
}

/** For the components that need calendar arithmetic. Throws with a hint when the text is not a day. */
export function toCalendarDate(value: DateString): CalendarDate {
  if (!isDateString(value)) {
    throw new Error(`"${value}" is not a day. Write it as year-month-day, for example "2026-06-10".`);
  }
  return parseDate(value);
}

export function toTime(value: TimeString): Time {
  try {
    return parseTime(value);
  } catch {
    throw new Error(`"${value}" is not a time. Write it as hours and minutes, for example "14:30".`);
  }
}

/** `14:30`, with seconds only when there are any. */
export function fromTime(time: Time): TimeString {
  const text = time.toString();
  return time.second === 0 && time.millisecond === 0 ? text.slice(0, 5) : text.slice(0, 8);
}

/**
 * Today, in the browser's time zone or the one you name. The server is
 * somewhere else, so call this after hydration or pass the zone.
 */
export function today(timeZone: string = getLocalTimeZone()): DateString {
  return todayInZone(timeZone).toString();
}

/** The local day a moment falls on. */
export function fromDate(date: Date): DateString {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The start of a day in the local time zone, for code that still needs a `Date`. */
export function toDate(value: DateString): Date {
  const { year, month, day } = toCalendarDate(value);
  return new Date(year, month - 1, day);
}

export function addDays(value: DateString, days: number): DateString {
  return toCalendarDate(value).add({ days }).toString();
}

/** Stays inside the month: one month after 31 January is 28 or 29 February. */
export function addMonths(value: DateString, months: number): DateString {
  return toCalendarDate(value).add({ months }).toString();
}

/** The number of days from one to the other. Negative when `to` is earlier. */
export function daysBetween(from: DateString, to: DateString): number {
  return toCalendarDate(to).compare(toCalendarDate(from));
}

export function startOfWeek(value: DateString, locale: string): DateString {
  return startOfCalendarWeek(toCalendarDate(value), locale).toString();
}

/** 0 for the first day of the week in this locale, 6 for the last. */
export function dayOfWeek(value: DateString, locale: string): number {
  return getDayOfWeek(toCalendarDate(value), locale);
}

export function isWithin(value: DateString, { start, end }: DateRange): boolean {
  return value >= start && value <= end;
}

export function eachDay({ start, end }: DateRange): DateString[] {
  const length = daysBetween(start, end) + 1;
  return Array.from({ length: Math.max(0, length) }, (_, index) => addDays(start, index));
}

/** Puts a range the right way round, for a drag that went backwards. */
export function orderRange(first: DateString, second: DateString): DateRange {
  return first <= second ? { start: first, end: second } : { start: second, end: first };
}

/** Writes a day in the reader's language. The time zone cannot move it. */
export function formatDay(value: DateString, locale: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
  const { year, month, day } = toCalendarDate(value);
  return dateFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Writes a range as short as the language allows, such as “10–18 June 2026”. */
export function formatDayRange(
  { start, end }: DateRange,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const moment = (value: DateString): Date => {
    const { year, month, day } = toCalendarDate(value);
    return new Date(Date.UTC(year, month - 1, day));
  };
  return dateFormat(locale, { ...options, timeZone: 'UTC' }).formatRange(moment(start), moment(end));
}
