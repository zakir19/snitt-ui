/**
 * The arithmetic of a calendar of events: which days an event covers, how
 * overlapping ones share a column, which row a long one takes and what moving
 * it does. Plain text in and out, so no time zone can shift a day.
 */
import { addDays, daysBetween, type DateString, type DateTimeString } from '../../lib/dates.ts';

export interface CalendarEvent {
  id: string;
  title: string;
  /** `2026-06-10T09:00`, or just the day for something that takes all of it. */
  start: DateTimeString | DateString;
  /** When it is over. For whole days it is the last day, counted in. */
  end: DateTimeString | DateString;
  /** Takes whole days. A start without a time means the same. */
  allDay?: boolean;
  /** Which of the chart colours it takes, to tell kinds apart. */
  tone?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
}

export const DAY_MINUTES = 1440;

export const dayOf = (value: string): DateString => value.slice(0, 10);

export const minutesOf = (value: string): number =>
  value.length > 10 ? Number(value.slice(11, 13)) * 60 + Number(value.slice(14, 16)) : 0;

/** A day and a number of minutes after its midnight, which may run into other days. */
export function stamp(day: DateString, minutes: number): DateTimeString {
  const over = Math.floor(minutes / DAY_MINUTES);
  const rest = minutes - over * DAY_MINUTES;
  const two = (value: number): string => String(value).padStart(2, '0');
  return `${over ? addDays(day, over) : day}T${two(Math.floor(rest / 60))}:${two(rest % 60)}`;
}

export const isAllDay = (event: CalendarEvent): boolean => event.allDay === true || event.start.length === 10;

export const minutesLong = (event: CalendarEvent): number =>
  daysBetween(dayOf(event.start), dayOf(event.end)) * DAY_MINUTES + minutesOf(event.end) - minutesOf(event.start);

/** Whole days, and anything a day long or more, sits in the row above the hours. */
export const inLane = (event: CalendarEvent): boolean => isAllDay(event) || minutesLong(event) >= DAY_MINUTES;

/** The first and last day an event touches. One that ends at midnight does not touch the day after. */
export function daysOf(event: CalendarEvent): { first: DateString; last: DateString } {
  const first = dayOf(event.start);
  let last = dayOf(event.end);
  if (!isAllDay(event) && minutesOf(event.end) === 0 && last > first) last = addDays(last, -1);
  return { first, last: last < first ? first : last };
}

export const snapTo = (minutes: number, step: number): number => Math.round(minutes / step) * step;

/** Moves an event without changing how long it is. */
export function shiftEvent(event: CalendarEvent, days: number, minutes = 0): CalendarEvent {
  if (!days && !minutes) return event;
  const move = (value: string): string =>
    value.length === 10 ? addDays(value, days) : stamp(addDays(dayOf(value), days), minutesOf(value) + minutes);
  return { ...event, start: move(event.start), end: move(event.end) };
}

/** Moves only the end. It never comes before the start plus `shortest` minutes. */
export function resizeEvent(event: CalendarEvent, days: number, minutes: number, shortest: number): CalendarEvent {
  if (isAllDay(event)) {
    const end = addDays(dayOf(event.end), days);
    const first = dayOf(event.start);
    const next = end < first ? first : end;
    return next === dayOf(event.end) ? event : { ...event, end: event.end.length === 10 ? next : stamp(next, minutesOf(event.end)) };
  }
  const length = minutesLong(event);
  const next = Math.max(Math.min(shortest, length), length + days * DAY_MINUTES + minutes);
  return next === length ? event : { ...event, end: stamp(dayOf(event.start), minutesOf(event.start) + next) };
}

export interface Segment {
  event: CalendarEvent;
  /** Minutes after midnight on this day. */
  from: number;
  to: number;
  startsBefore: boolean;
  endsAfter: boolean;
}

/** The parts of the timed events that fall on one day. */
export function segmentsOn(events: readonly CalendarEvent[], day: DateString): Segment[] {
  return events.flatMap((event) => {
    if (inLane(event)) return [];
    const offset = daysBetween(day, dayOf(event.start)) * DAY_MINUTES;
    const start = offset + minutesOf(event.start);
    const end = start + Math.max(0, minutesLong(event));
    // Something without length still happens on its day.
    if (start >= DAY_MINUTES || end < 0 || (end === 0 && start < 0)) return [];
    return [{ event, from: Math.max(0, start), to: Math.min(DAY_MINUTES, end), startsBefore: start < 0, endsAfter: end > DAY_MINUTES }];
  });
}

export interface Placed extends Segment {
  /** Which column it starts in, out of `columns`. */
  column: number;
  columns: number;
  /** How many columns it takes: more than one when the ones beside it are free. */
  span: number;
}

/**
 * Lets events that overlap share the width. Events that touch each other,
 * directly or through others, are cut into the same number of columns.
 * `shortest` is the height the smallest block is drawn with, in minutes.
 */
export function packColumns(segments: readonly Segment[], shortest = 30): Placed[] {
  const until = (segment: Segment): number => Math.max(segment.to, segment.from + shortest);
  const sorted = [...segments].sort((a, b) => a.from - b.from || b.to - a.to || a.event.id.localeCompare(b.event.id));
  const placed: Placed[] = [];
  let cluster: Placed[] = [];
  let ends: number[] = [];
  let latest = -1;

  const close = (): void => {
    for (const item of cluster) {
      item.columns = ends.length;
      let next = item.column + 1;
      while (
        next < ends.length &&
        !cluster.some((other) => other.column === next && other.from < until(item) && until(other) > item.from)
      ) {
        next += 1;
      }
      item.span = next - item.column;
    }
    placed.push(...cluster);
    cluster = [];
    ends = [];
  };

  for (const segment of sorted) {
    if (segment.from >= latest) close();
    let column = ends.findIndex((end) => end <= segment.from);
    if (column < 0) column = ends.length;
    ends[column] = until(segment);
    latest = Math.max(latest, until(segment));
    cluster.push({ ...segment, column, columns: 1, span: 1 });
  }
  close();
  return placed;
}

export interface Bar {
  event: CalendarEvent;
  /** Index of the first day it covers among the days asked about. */
  start: number;
  span: number;
  lane: number;
  startsBefore: boolean;
  endsAfter: boolean;
}

/**
 * Rows of bars over a run of days, such as a week. Long ones go first, so they
 * sit on top. The one named in `keep` goes before all of them.
 */
export function packLanes(events: readonly CalendarEvent[], days: readonly DateString[], keep?: string): Bar[] {
  const opening = days[0];
  const closing = days.at(-1);
  if (!opening || !closing) return [];
  const taken: boolean[][] = [];
  return events
    .flatMap((event) => {
      const { first, last } = daysOf(event);
      if (last < opening || first > closing) return [];
      const start = Math.max(0, daysBetween(opening, first));
      const span = Math.min(days.length - 1, daysBetween(opening, last)) - start + 1;
      return [{ event, start, span, lane: 0, startsBefore: first < opening, endsAfter: last > closing }];
    })
    .sort(
      (a, b) =>
        Number(b.event.id === keep) - Number(a.event.id === keep) ||
        a.start - b.start ||
        b.span - a.span ||
        Number(isAllDay(b.event)) - Number(isAllDay(a.event)) ||
        a.event.start.localeCompare(b.event.start) ||
        a.event.id.localeCompare(b.event.id),
    )
    .map((bar) => {
      const free = (lane: number): boolean => !taken[lane]?.slice(bar.start, bar.start + bar.span).some(Boolean);
      let lane = 0;
      while (!free(lane)) lane += 1;
      const row = (taken[lane] ??= []);
      for (let day = bar.start; day < bar.start + bar.span; day += 1) row[day] = true;
      return { ...bar, lane };
    });
}

/**
 * Keeps at most `max` rows. A day with more gives its last row to the “more”
 * link, so a bar that would sit there, on any of its days, is left out.
 */
export function fitLanes(bars: readonly Bar[], days: number, max: number): { shown: Bar[]; hidden: number[] } {
  const covers = (bar: Bar, day: number): boolean => day >= bar.start && day < bar.start + bar.span;
  const full = Array.from({ length: days }, (_, day) => bars.some((bar) => covers(bar, day) && bar.lane >= max));
  const shown = bars.filter((bar) => bar.lane < max - (full.some((over, day) => over && covers(bar, day)) ? 1 : 0));
  const hidden = full.map((_, day) => bars.filter((bar) => covers(bar, day) && !shown.includes(bar)).length);
  return { shown, hidden };
}
