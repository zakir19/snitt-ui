/**
 * Calendar days as text, `2026-06-10`, worked out in UTC. A `Date` made from a
 * day moves to the day before in half of the world, and the browser's own
 * language is not the one the server wrote with.
 */

const DAY = 86_400_000;

/** Milliseconds since 1970 at the start of a day, for a scale. */
export function parseDay(day: string): number {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

export function addDays(day: string, count: number): string {
  return new Date(parseDay(day) + count * DAY).toISOString().slice(0, 10);
}

/** Whole days from one to the other. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDay(to) - parseDay(from)) / DAY);
}

/** A day in words: “10 June” unless you ask for something else. */
export function formatDay(day: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }, locale = 'en-GB'): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(parseDay(day));
}
