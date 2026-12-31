'use client';

import { cloneElement, useCallback, useId, useSyncExternalStore, type ComponentProps } from 'react';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { dateFormat, relativeTimeFormat } from '../../lib/intl.ts';
import { cn } from '../../lib/utils.ts';
import { useLocale } from '../locale-provider/locale-provider.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../tooltip/tooltip.tsx';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30.44 * DAY;

/** The largest unit that still says something, and how long until the words can change. */
function split(difference: number): [value: number, unit: Intl.RelativeTimeFormatUnit, wait: number] {
  const size = Math.abs(difference);
  const sign = Math.sign(difference);
  const count = (unit: number): number => sign * Math.max(1, Math.round(size / unit));
  if (size < 45 * SECOND) return [0, 'second', 10 * SECOND];
  if (size < 45 * MINUTE) return [count(MINUTE), 'minute', 20 * SECOND];
  if (size < 22 * HOUR) return [count(HOUR), 'hour', 5 * MINUTE];
  if (size < 26 * DAY) return [count(DAY), 'day', HOUR];
  if (size < 11 * MONTH) return [count(MONTH), 'month', HOUR];
  return [count(365.25 * DAY), 'year', HOUR];
}

// One timer for every time on the page. It wakes when the next one of them can
// change, so a page of old comments costs one wake-up an hour.
const listeners = new Map<() => void, () => number>();
let timer: ReturnType<typeof setTimeout> | undefined;
/** When the timer that is set will go off. */
let due = Infinity;

/**
 * Sets the timer, but never later than it already is: a list that keeps getting
 * new items would otherwise push it away for ever.
 */
function schedule(): void {
  if (listeners.size) {
    const wait = Math.min(...[...listeners.values()].map((next) => next()));
    if (Date.now() + wait >= due) return;
    clearTimeout(timer);
    due = Date.now() + wait;
    timer = setTimeout(tick, wait);
  } else {
    clearTimeout(timer);
    due = Infinity;
  }
}

function tick(): void {
  clearTimeout(timer);
  due = Infinity;
  for (const listener of listeners.keys()) listener();
  schedule();
}

/** A hidden tab throttles timers, so catch up the moment it is shown again. */
function catchUp(): void {
  if (!document.hidden) tick();
}

function watch(listener: () => void, wait: () => number): () => void {
  if (!listeners.size) document.addEventListener('visibilitychange', catchUp);
  listeners.set(listener, wait);
  schedule();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) document.removeEventListener('visibilitychange', catchUp);
    schedule();
  };
}

function momentOf(value: string | number): number {
  const moment = typeof value === 'number' ? value : Date.parse(value);
  if (Number.isNaN(moment)) {
    throw new Error(`"${value}" is not a moment. Write it like "2026-06-10T14:30:00Z", or pass milliseconds.`);
  }
  return moment;
}

export interface RelativeTimeProps extends Omit<ComponentProps<'time'>, 'children' | 'dateTime'> {
  /** The moment, as ISO text with a time zone (`2026-06-10T14:30:00Z`) or as milliseconds. */
  date: string | number;
  /**
   * How long the words are: “3 minutes ago”, “3 min. ago” or “3m ago”.
   * @default 'long'
   */
  format?: 'long' | 'short' | 'narrow';
  /** Holds “now” still, for tests, screenshots and reports. */
  now?: string | number;
  /** From this many days away it writes the date instead. */
  dateAfter?: number;
  /**
   * Shows the full date on hover and focus, and puts it in the tab order.
   * @default true
   */
  tooltip?: boolean;
  /** The time zone the full date is written in. The reader’s own when left out. */
  timeZone?: string;
}

/** “3 minutes ago”, kept up to date, with the full date one hover away. */
function RelativeTime({
  date,
  format = 'long',
  now,
  dateAfter,
  tooltip = true,
  timeZone,
  className,
  'aria-describedby': ownDescription,
  ...props
}: RelativeTimeProps) {
  const locale = useLocale();
  const hydrated = useHydrated();
  const describedBy = useId();
  const moment = momentOf(date);
  const fixed = now === undefined ? undefined : momentOf(now);
  // The server does not know the reader's zone, so until then it is UTC.
  const zone = timeZone ?? (hydrated ? undefined : 'UTC');
  const short = dateFormat(locale, { dateStyle: 'medium', timeZone: zone }).format(moment);
  const full = dateFormat(locale, { dateStyle: 'full', timeStyle: 'short', timeZone: zone }).format(moment);

  const write = (at: number): string => {
    if (dateAfter !== undefined && Math.abs(moment - at) >= dateAfter * DAY) return short;
    const [value, unit] = split(moment - at);
    return relativeTimeFormat(locale, { numeric: 'auto', style: format }).format(value, unit);
  };
  const subscribe = useCallback(
    (listener: () => void) =>
      fixed === undefined ? watch(listener, () => split(moment - Date.now())[2]) : () => {},
    [moment, fixed],
  );
  // The text itself is the snapshot: nothing renders until the words change.
  const text = useSyncExternalStore(
    subscribe,
    () => write(fixed ?? Math.floor(Date.now() / SECOND) * SECOND),
    () => (fixed === undefined ? short : write(fixed)),
  );

  const time = (
    <time
      data-slot="relative-time"
      dateTime={new Date(moment).toISOString()}
      className={cn(
        tooltip &&
          'sn-focus rounded-sm underline decoration-input decoration-dotted underline-offset-4 transition-[text-decoration-color] duration-120 hover:decoration-current focus-visible:decoration-current data-popup-open:decoration-current',
        className,
      )}
      {...props}
      aria-describedby={ownDescription}
    >
      {text}
    </time>
  );
  if (!tooltip) return time;

  return (
    <Tooltip>
      <TooltipTrigger
        render={cloneElement(time, { 'aria-describedby': ownDescription ? `${ownDescription} ${describedBy}` : describedBy })}
        tabIndex={0}
      />
      <span id={describedBy} hidden>
        {full}
      </span>
      <TooltipContent>{full}</TooltipContent>
    </Tooltip>
  );
}

export { RelativeTime };
