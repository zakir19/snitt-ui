'use client';

import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { createContext, use, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, useMemo } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useElementSize } from '../../hooks/use-element-size.ts';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import {
  addDays,
  addMonths,
  dayOfWeek,
  daysBetween,
  formatDay,
  formatDayRange,
  startOfWeek,
  today,
  type DateString,
  type DateTimeString,
  type TimeString,
} from '../../lib/dates.ts';
import { dateFormat } from '../../lib/intl.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion, travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../popover/popover.tsx';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control.tsx';
import {
  DAY_MINUTES,
  dayOf,
  daysOf,
  fitLanes,
  inLane,
  isAllDay,
  minutesOf,
  packColumns,
  packLanes,
  resizeEvent,
  segmentsOn,
  shiftEvent,
  stamp,
  type Bar,
  type CalendarEvent,
} from './layout.ts';
import { useEventDrag, type DragState, type NewRange } from './use-event-drag.ts';

export type { CalendarEvent } from './layout.ts';
export type { NewRange as CalendarNewEvent } from './use-event-drag.ts';

export type EventCalendarView = 'month' | 'week' | 'day' | 'agenda';

const defaultLabels = defineLabels({
  calendar: 'Events',
  previous: 'Previous',
  next: 'Next',
  today: 'Today',
  view: 'View',
  month: 'Month',
  week: 'Week',
  day: 'Day',
  agenda: 'Agenda',
  allDay: 'All day',
  hours: 'Hours',
  nothing: 'Nothing planned',
  more: { one: '{count} more', other: '{count} more' },
  moreOn: { one: '{count} more on {day}', other: '{count} more on {day}' },
  moveHint: 'Press Space to move it.',
  pickedUp: '{title} picked up. Arrows move it, Shift with arrows changes the end, Enter drops it, Escape puts it back.',
  at: '{title}, {when}',
  dropped: '{title} moved to {when}',
  putBack: '{title} put back',
});

export type EventCalendarLabels = Partial<typeof defaultLabels>;

/** The height of an hour in the week and day views, in pixels. */
const HOUR = 48;
/** Height of one row of bars, gap included. */
const LANE = 24;
/** Where the first bar of a day starts, under its number. */
const HEAD = 34;
/** Narrower than this, a grid of days cannot be read. */
const NARROW = 560;
const VIEWS: readonly EventCalendarView[] = ['month', 'week', 'day', 'agenda'];

const TONES = [
  '[--tone:var(--color-chart-1)]',
  '[--tone:var(--color-chart-2)]',
  '[--tone:var(--color-chart-3)]',
  '[--tone:var(--color-chart-4)]',
  '[--tone:var(--color-chart-5)]',
  '[--tone:var(--color-chart-6)]',
  '[--tone:var(--color-chart-7)]',
  '[--tone:var(--color-chart-8)]',
] as const;

const toneOf = (event: CalendarEvent): string => TONES[(event.tone ?? 1) - 1] ?? TONES[0];

/** Days of another month and hours outside work sit between the card and the page, in both modes. */
const shade = 'bg-[color-mix(in_oklab,var(--color-card)_25%,var(--color-background))]';

/** The chart colours, dark enough for white words in both modes. */
const fill = 'bg-[color-mix(in_oklab,var(--tone),black_22%)] text-white'; // lint-ok: raw-color - it lies on a fill that is made dark enough for it

function Dot() {
  return (
    <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-(--tone) forced-colors:bg-[CanvasText] forced-colors:forced-color-adjust-none" />
  );
}

const moment = (value: string): Date => {
  const [year = 0, month = 1, day = 1] = dayOf(value).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 0, minutesOf(value)));
};

/** As short as the language allows: “9 AM”, “13:30”. */
const timeText = (value: string, locale: string): string =>
  dateFormat(locale, { hour: 'numeric', minute: minutesOf(value) % 60 ? '2-digit' : undefined, timeZone: 'UTC' }).format(moment(value));

/** When something happens, in words. */
function whenText(event: CalendarEvent, locale: string): string {
  const day: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
  const { first, last } = daysOf(event);
  if (isAllDay(event)) return first === last ? formatDay(first, locale, day) : formatDayRange({ start: first, end: last }, locale, day);
  return dateFormat(locale, { ...day, hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).formatRange(moment(event.start), moment(event.end));
}

const monthStart = (day: DateString): DateString => `${day.slice(0, 8)}01`;

/** The days a view is about. */
function periodOf(view: EventCalendarView, date: DateString, locale: string): DateString[] {
  let first = date;
  let length = 1;
  if (view === 'week') {
    first = startOfWeek(date, locale);
    length = 7;
  } else if (view !== 'day') {
    first = monthStart(date);
    length = daysBetween(first, addMonths(first, 1));
  }
  return Array.from({ length }, (_, index) => addDays(first, index));
}

interface Held {
  original: CalendarEvent;
  draft: CalendarEvent;
}

interface CalendarState {
  locale: string;
  text: typeof defaultLabels;
  events: CalendarEvent[];
  date: DateString | null;
  view: EventCalendarView;
  /** What is really drawn: a narrow screen reads weeks and months as a list. */
  shown: EventCalendarView;
  compact: boolean;
  views: readonly EventCalendarView[];
  current: DateTimeString | null;
  maxPerDay: number;
  dayStart: number;
  dayEnd: number;
  working: { start: number; end: number; days: readonly number[] };
  drag: DragState;
  held: Held | null;
  /** The last event moved by hand or keys, which a full day must not hide. */
  kept: string | null;
  readOnly: boolean;
  hintId: string;
  canCreate: boolean;
  setView: (view: EventCalendarView) => void;
  /** Shows another day. `quiet` is for keys, which should not slide. */
  setDate: (day: DateString, quiet?: boolean) => void;
  select: (event: CalendarEvent) => void;
  create: (range: NewRange) => void;
  grab: ReturnType<typeof useEventDrag>['grab'];
  draw: ReturnType<typeof useEventDrag>['draw'];
  eventKey: (keys: KeyboardEvent, event: CalendarEvent, place: Place) => void;
  cancelHold: () => void;
  quiet: { current: boolean };
}

const CalendarContext = createContext<CalendarState | null>(null);

function useCalendarState(): CalendarState {
  const state = use(CalendarContext);
  if (!state) throw new Error('This part has to be inside an EventCalendar.');
  return state;
}

/** Where an event is drawn decides what the arrow keys do to it. */
type Place = 'bar' | 'block';

export interface EventCalendarProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The events, when you hold them yourself. */
  events?: readonly CalendarEvent[];
  /** The starting events when the calendar holds them. */
  defaultEvents?: readonly CalendarEvent[];
  /** Called after an event is moved or resized, with all events and the changed one. */
  onEventsChange?: (events: CalendarEvent[], changed: CalendarEvent) => void;
  /** Called when an event is pressed. */
  onEventSelect?: (event: CalendarEvent) => void;
  /** Called when someone draws over empty time. Add the event to your list. */
  onEventCreate?: (range: NewRange) => void;
  /** Which view is shown. */
  view?: EventCalendarView;
  /**
   * The view to open with.
   * @default 'month'
   */
  defaultView?: EventCalendarView;
  /** Called with the new view. */
  onViewChange?: (view: EventCalendarView) => void;
  /**
   * The views to offer.
   * @default ['month', 'week', 'day', 'agenda']
   */
  views?: readonly EventCalendarView[];
  /** A day in the period shown, as `2026-06-10`. */
  date?: DateString;
  /** The day to open on. Left out, the day of the first event, or today. */
  defaultDate?: DateString;
  /** Called when another day or period is shown. */
  onDateChange?: (date: DateString) => void;
  /** The current moment, for the now line. Left out, the browser's clock. */
  now?: DateTimeString;
  /**
   * The first hour drawn. Earlier events stretch it.
   * @default '07:00'
   */
  dayStart?: TimeString;
  /**
   * The last hour drawn. Later events stretch it.
   * @default '19:00'
   */
  dayEnd?: TimeString;
  /**
   * The hours and weekdays (1 is Monday) left light. The rest are shaded.
   * @default { start: '08:00', end: '17:00', days: [1, 2, 3, 4, 5] }
   */
  workingHours?: { start: TimeString; end: TimeString; days?: readonly number[] };
  /**
   * The minutes that moving, resizing and drawing snap to.
   * @default 15
   */
  step?: number;
  /**
   * Rows of events in a day of the month view before “more” takes over.
   * @default 3
   */
  maxPerDay?: number;
  /**
   * Stops events being moved, resized or drawn.
   * @default false
   */
  readOnly?: boolean;
  /** Replaces the built-in texts. */
  labels?: EventCalendarLabels;
  /** Your own arrangement of the toolbar and content. Left out, both. */
  children?: ReactNode;
}

const minutesAt = (time: TimeString): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Events on a month, a week, a day or in a list, that can be moved by hand or keys. */
function EventCalendar({
  events: given,
  defaultEvents,
  onEventsChange,
  onEventSelect,
  onEventCreate,
  view: givenView,
  defaultView = 'month',
  onViewChange,
  views = VIEWS,
  date: givenDate,
  defaultDate,
  onDateChange,
  now,
  dayStart = '07:00',
  dayEnd = '19:00',
  workingHours,
  step = 15,
  maxPerDay = 3,
  readOnly = false,
  labels,
  className,
  children,
  ref,
  ...props
}: EventCalendarProps) {
  const locale = useLocale();
  const text = useLabels('event-calendar', defaultLabels, labels);
  const hydrated = useHydrated();
  const root = useRef<HTMLDivElement | null>(null);
  const hintId = useId();
  const { width } = useElementSize(root);
  const compact = width > 0 && width < NARROW;

  const [list, setList] = useControllableState<readonly CalendarEvent[]>({ value: given, defaultValue: defaultEvents ?? [] });
  const [view, setView] = useControllableState<EventCalendarView>({ value: givenView, defaultValue: defaultView, onChange: onViewChange });
  const [own, setOwn] = useState<DateString | null>(
    () => defaultDate ?? (list.length ? dayOf(list.map((event) => event.start).sort()[0]!) : now ? dayOf(now) : null),
  );
  const date = givenDate ?? own ?? (hydrated ? today() : null);
  const shown = compact && (view === 'week' || view === 'month') ? 'agenda' : view;
  const quiet = useRef(false);

  const setDate = (day: DateString, silent = false): void => {
    if (day === date) return;
    quiet.current = silent;
    if (givenDate === undefined) setOwn(day);
    onDateChange?.(day);
  };

  const [clock, setClock] = useState<DateTimeString | null>(null);
  useEffect(() => {
    prepareAnnouncer();
    const tick = (): void => {
      const time = new Date();
      setClock(stamp(today(), time.getHours() * 60 + time.getMinutes()));
    };
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, []);
  const current = now ?? clock;

  const change = (next: CalendarEvent): void => {
    const all = list.map((event) => (event.id === next.id ? next : event));
    setList(all);
    onEventsChange?.(all, next);
  };

  const working = {
    start: minutesAt(workingHours?.start ?? '08:00'),
    end: minutesAt(workingHours?.end ?? '17:00'),
    days: workingHours?.days ?? [1, 2, 3, 4, 5],
  };
  // Events outside the usual hours stretch the grid, so nothing is ever cut off.
  const visible = date ? periodOf(shown, date, locale) : [];
  const timed = visible.flatMap((day) => segmentsOn(list as CalendarEvent[], day));
  const from = Math.floor(Math.min(minutesAt(dayStart), ...timed.map((item) => item.from)) / 60) * 60;
  const to = Math.ceil(Math.max(dayEnd === '24:00' ? DAY_MINUTES : minutesAt(dayEnd), ...timed.map((item) => item.to)) / 60) * 60;

  const say = (event: CalendarEvent): string => whenText(event, locale);
  const [kept, setKept] = useState<string | null>(null);

  const { drag, grab, draw, dragged } = useEventDrag({
    root,
    step,
    dayStart: from,
    dayEnd: to,
    hourHeight: HOUR,
    onChange: change,
    onCreate: readOnly ? undefined : onEventCreate,
    onDrop: (event) => {
      setKept(event.id);
      announce(fillLabel(locale, text.dropped, { title: event.title, when: say(event) }));
    },
  });

  const [held, setHeld] = useState<Held | null>(null);
  const refocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = refocus.current;
    if (!id) return;
    const button = root.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"] button`);
    if (!button) return;
    refocus.current = null;
    if (document.activeElement !== button) button.focus();
  });

  const cancelHold = (): void => {
    if (!held) return;
    setHeld(null);
    announce(fillLabel(locale, text.putBack, { title: held.original.title }));
  };

  const eventKey = (keys: KeyboardEvent, event: CalendarEvent, place: Place): void => {
    if (readOnly || isComposing(keys)) return;
    const holding = held?.original.id === event.id ? held : null;
    if (!holding) {
      if (keys.key !== ' ') return;
      keys.preventDefault();
      setHeld({ original: event, draft: event });
      setKept(event.id);
      // Moving it to the top row draws it anew in some weeks.
      refocus.current = event.id;
      announce(fillLabel(locale, text.pickedUp, { title: event.title }), 'assertive');
      return;
    }
    const rtl = getComputedStyle(keys.currentTarget).direction === 'rtl';
    const side = keys.key === 'ArrowRight' ? (rtl ? -1 : 1) : keys.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
    const vertical = keys.key === 'ArrowDown' ? 1 : keys.key === 'ArrowUp' ? -1 : 0;
    if (keys.key === 'Enter' || keys.key === ' ') {
      keys.preventDefault();
      refocus.current = event.id;
      setHeld(null);
      if (holding.draft !== holding.original) {
        change(holding.draft);
        announce(fillLabel(locale, text.dropped, { title: event.title, when: say(holding.draft) }));
      } else announce(fillLabel(locale, text.putBack, { title: event.title }));
    } else if (keys.key === 'Escape') {
      keys.preventDefault();
      // Inside a dialog, Escape puts the event back and leaves the dialog open.
      keys.stopPropagation();
      refocus.current = event.id;
      cancelHold();
    } else if (side || vertical) {
      keys.preventDefault();
      // Rows of days are a week apart. In the hours, up and down is time.
      const days = side + (place === 'bar' && shown === 'month' ? vertical * 7 : 0);
      const minutes = place === 'block' ? vertical * step : 0;
      const next = keys.shiftKey
        ? resizeEvent(holding.draft, place === 'bar' ? days : 0, minutes, step)
        : shiftEvent(holding.draft, days, minutes);
      if (next === holding.draft) return;
      refocus.current = event.id;
      setHeld({ original: holding.original, draft: next });
      announce(fillLabel(locale, text.at, { title: next.title, when: say(next) }));
      const first = daysOf(next).first;
      if (!keys.shiftKey && date && !periodOf(shown, date, locale).includes(first)) setDate(first, true);
    }
  };

  const draft = held?.draft ?? (drag?.kind === 'end' ? drag.draft : undefined);
  const events = draft ? list.map((event) => (event.id === draft.id ? draft : event)) : (list as CalendarEvent[]);

  // Something newly added grows into its place.
  const known = useRef<Set<string> | null>(null);
  useLayoutEffect(() => {
    const before = known.current;
    known.current = new Set(list.map((event) => event.id));
    if (!before) return;
    for (const event of list) {
      if (before.has(event.id)) continue;
      for (const node of root.current?.querySelectorAll(`[data-event-id="${CSS.escape(event.id)}"]`) ?? []) {
        motion(node, { scale: ['0.92', '1'] }, { spring: 'pop' });
        motion(node, { opacity: [0, 1] }, { duration: 120 });
      }
    }
  }, [list]);

  const state: CalendarState = {
    locale,
    text,
    events,
    date,
    view,
    shown,
    compact,
    views,
    current,
    maxPerDay,
    dayStart: from,
    dayEnd: to,
    working,
    drag,
    held,
    kept,
    readOnly,
    hintId,
    canCreate: !readOnly && Boolean(onEventCreate),
    setView,
    setDate,
    select: (event) => {
      if (!dragged.current) onEventSelect?.(event);
    },
    create: (range) => onEventCreate?.(range),
    grab,
    draw,
    eventKey,
    cancelHold,
    quiet,
  };

  const bothRefs = useMemo(() => mergeRefs(root, ref), [ref]);
  return (
    <CalendarContext value={state}>
      <div
        ref={bothRefs}
        data-slot="event-calendar"
        data-dragging={drag ? '' : undefined}
        role="group"
        aria-label={text.calendar}
        className={cn('relative isolate flex w-full min-w-0 flex-col gap-3 data-dragging:select-none', className)}
        {...props}
      >
        {children ?? (
          <>
            <EventCalendarToolbar />
            <EventCalendarContent />
          </>
        )}
        <span id={hintId} hidden>
          {text.moveHint}
        </span>
      </div>
    </CalendarContext>
  );
}

export interface EventCalendarToolbarProps extends ComponentProps<'div'> {}

/** Back, today, forward, the name of the period and the choice of view. */
function EventCalendarToolbar({ className, children, ...props }: EventCalendarToolbarProps) {
  const { locale, text, date, view, shown, compact, views, current, setDate, setView } = useCalendarState();
  const step = (way: number): void => {
    if (!date) return;
    setDate(view === 'day' ? addDays(date, way) : view === 'week' ? addDays(date, way * 7) : addMonths(date, way));
  };

  let title = '';
  if (date) {
    if (view === 'day') title = formatDay(date, locale, { weekday: 'long', day: 'numeric', month: 'long' });
    else if (view === 'week') {
      const days = periodOf('week', date, locale);
      title = formatDayRange({ start: days[0]!, end: days[6]! }, locale, { day: 'numeric', month: 'short', year: 'numeric' });
    } else title = formatDay(date, locale, { month: 'long', year: 'numeric' });
  }
  // A narrow screen has no room for grids, so it offers the day and the list.
  const offered = compact ? views.filter((item) => item === 'day' || item === 'agenda') : views;
  const chosen = compact && shown === 'agenda' ? 'agenda' : view;

  return (
    <div data-slot="event-calendar-toolbar" className={cn('flex flex-wrap items-center gap-x-3 gap-y-2', className)} {...props}>
      <div className="sn-cut-x">
        <Button variant="secondary" size="icon" aria-label={text.previous} onClick={() => step(-1)}>
          <ChevronLeftIcon className="rtl:-scale-x-100" />
        </Button>
        <Button variant="secondary" onClick={() => setDate(current ? dayOf(current) : today())}>
          {text.today}
        </Button>
        <Button variant="secondary" size="icon" aria-label={text.next} onClick={() => step(1)}>
          <ChevronRightIcon className="rtl:-scale-x-100" />
        </Button>
      </div>
      <h2 data-slot="event-calendar-title" aria-live="polite" className="min-w-0 flex-1 text-base font-semibold">
        {title}
      </h2>
      {children}
      {offered.length > 1 ? (
        <SegmentedControl
          aria-label={text.view}
          size="sm"
          value={chosen}
          onValueChange={(next) => setView(next as EventCalendarView)}
          className="max-[30rem]:w-full"
        >
          {offered.map((item) => (
            <SegmentedControlItem key={item} value={item}>
              {text[item]}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      ) : null}
    </div>
  );
}

export interface EventCalendarContentProps extends ComponentProps<'div'> {}

/** The view itself. It slides the way time goes and fades between views. */
function EventCalendarContent({ className, ...props }: EventCalendarContentProps) {
  const { locale, date, shown, quiet } = useCalendarState();
  const box = useRef<HTMLDivElement>(null);
  const first = date ? periodOf(shown, date, locale)[0]! : '';
  const last = useRef({ shown, first });

  useLayoutEffect(() => {
    const element = box.current;
    const before = last.current;
    last.current = { shown, first };
    const silent = quiet.current;
    quiet.current = false;
    if (!element || !before.first || (before.shown === shown && before.first === first)) return;
    if (before.shown === shown) {
      if (silent) return;
      const way = (first > before.first ? 1 : -1) * (getComputedStyle(element).direction === 'rtl' ? -1 : 1);
      travel(element, 'translate', [way * 28, 0], { spring: 'move' });
    }
    // Never from nothing: an empty frame between two months reads as a flash.
    motion(element, { opacity: [0.35, 1] }, { duration: 150 });
  }, [shown, first, quiet]);

  return (
    <div data-slot="event-calendar-content" data-view={shown} className={cn('min-w-0 overflow-clip [overflow-clip-margin:4px]', className)} {...props}>
      <div ref={box}>{date ? shown === 'month' ? <MonthView date={date} /> : shown === 'agenda' ? <AgendaView date={date} /> : <TimeView date={date} /> : null}</div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * One event, wherever it is drawn.
 * ------------------------------------------------------------------------- */

interface ChipProps {
  event: CalendarEvent;
  place: Place;
  startsBefore: boolean;
  endsAfter: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

function EventChip({ event, place, startsBefore, endsAfter, className, style, children }: ChipProps) {
  const { locale, drag, held, readOnly, hintId, select, grab, eventKey, cancelHold } = useCalendarState();
  const lifted = drag?.kind === 'move' && drag.event.id === event.id;
  const holding = held?.original.id === event.id;

  return (
    <div
      data-slot="event-calendar-event"
      data-event-id={event.id}
      data-lifted={lifted || undefined}
      data-held={holding || undefined}
      className={cn(
        'group/event absolute flex min-w-0 rounded-md border border-transparent select-none [-webkit-touch-callout:none]',
        '[transition:border-radius_var(--spring-loose),background-color_120ms_ease,box-shadow_120ms_ease] motion-reduce:transition-[background-color]',
        toneOf(event),
        fill,
        startsBefore && 'rounded-s-none',
        endsAfter && 'rounded-e-none',
        // Where it was is left as a slot cut out of the calendar.
        'data-lifted:border-dashed data-lifted:border-input data-lifted:bg-transparent data-lifted:*:invisible',
        // Picked up with the keyboard: loose, ringed and above the rest.
        'data-held:z-10! data-held:rounded-xl data-held:shadow-lg data-held:outline-2 data-held:outline-ring',
        !lifted && 'hover:bg-[color-mix(in_oklab,var(--tone),black_34%)]',
        className,
      )}
      style={style}
    >
      <button
        type="button"
        data-slot="event-calendar-event-button"
        aria-describedby={readOnly ? undefined : hintId}
        className={cn('sn-focus-inset flex size-full min-w-0 cursor-pointer overflow-hidden rounded-[inherit] px-1 text-start text-xs [--ring:currentColor]', !readOnly && 'active:cursor-grabbing')}
        onClick={() => select(event)}
        onKeyDown={(keys) => eventKey(keys, event, place)}
        // Space presses a button when it is let go, which would open the event.
        onKeyUp={(keys) => !readOnly && keys.key === ' ' && keys.preventDefault()}
        onPointerDown={readOnly ? undefined : (down) => grab(down, event, 'move')}
        onBlur={(blur) => {
          if (!holding) return;
          if (blur.relatedTarget) return cancelHold();
          // Nothing took the focus. An event that moves to another day is drawn anew, which is not
          // leaving it. One that is still there and no longer focused was left.
          const button = blur.currentTarget;
          setTimeout(() => {
            if (button.isConnected && document.activeElement !== button) cancelHold();
          });
        }}
      >
        {children}
        <span className="sr-only">{`, ${whenText(event, locale)}`}</span>
      </button>
      {readOnly || endsAfter || (place === 'bar' && !inLane(event)) ? null : (
        <span
          aria-hidden="true"
          data-slot="event-calendar-resize"
          onPointerDown={(down) => grab(down, event, 'end')}
          className={cn(
            'absolute z-1 flex touch-none items-center justify-center opacity-0 group-focus-within/event:opacity-100 group-hover/event:opacity-100 pointer-coarse:opacity-100',
            place === 'block' ? 'inset-x-0 bottom-0 h-2 cursor-ns-resize' : 'inset-y-0 inset-e-0 w-2 cursor-ew-resize',
          )}
        >
          <span className={cn('rounded-full bg-current', place === 'block' ? 'h-0.5 w-5' : 'h-3 w-0.5')} />
        </span>
      )}
    </div>
  );
}

/** A bar across one or more days, placed in the cell of its first. */
function BarChip({ bar, top }: { bar: Bar; top: number }) {
  const { locale } = useCalendarState();
  const { event, span } = bar;
  const timed = !inLane(event);
  return (
    <EventChip
      event={event}
      place="bar"
      startsBefore={bar.startsBefore}
      endsAfter={bar.endsAfter}
      className={cn('z-1 h-[22px]', timed && span === 1 && 'bg-transparent text-foreground hover:bg-accent')}
      style={{
        top,
        insetInlineStart: 2,
        width: `calc(${span * 100}% + ${span - 1} * var(--cut, 2px) - 4px)`,
      }}
    >
      {/* The time drops to a second line, out of sight, before it would shorten the title. */}
      <span className="flex h-5 w-full min-w-0 flex-wrap content-start items-center gap-x-1 overflow-hidden leading-5">
        {timed ? <Dot /> : null}
        <span dir="auto" className={cn('truncate font-medium', timed ? 'max-w-[calc(100%-0.75rem)]' : 'max-w-full')}>{event.title}</span>
        {timed ? <bdi className="whitespace-nowrap tabular-nums">{timeText(event.start, locale)}</bdi> : null}
      </span>
    </EventChip>
  );
}

/** Which days a drag or a drawing is over. */
function targetOf(drag: DragState): { first: DateString; last: DateString } | null {
  if (drag?.kind === 'move') return daysOf(drag.draft);
  if (drag?.kind === 'create' && drag.range.allDay) return { first: drag.range.start, last: drag.range.end };
  return null;
}

/* ---------------------------------------------------------------------------
 * Month.
 * ------------------------------------------------------------------------- */

function MonthView({ date }: { date: DateString }) {
  const state = useCalendarState();
  const { locale, text, events, current, maxPerDay, drag, kept, views, canCreate, setDate, setView, create, draw } = state;
  const grid = useRef<HTMLDivElement>(null);
  const focusDay = useRef<DateString | null>(null);
  const month = date.slice(0, 7);
  const first = startOfWeek(monthStart(date), locale);
  const weeks = Math.ceil((daysBetween(first, addDays(addMonths(monthStart(date), 1), -1)) + 1) / 7);
  const target = targetOf(drag);

  useLayoutEffect(() => {
    const day = focusDay.current;
    if (!day) return;
    focusDay.current = null;
    grid.current?.querySelector<HTMLElement>(`[data-slot="event-calendar-day-number"][data-day="${day}"]`)?.focus();
  });

  const openDay = (day: DateString): void => {
    setDate(day, true);
    if (views.includes('day')) setView('day');
  };

  const onKeyDown = (keys: KeyboardEvent<HTMLButtonElement>, day: DateString): void => {
    const rtl = getComputedStyle(keys.currentTarget).direction === 'rtl';
    const side = rtl ? -1 : 1;
    // With Alt, Control or Command the key belongs to the browser.
    if (keys.altKey || keys.ctrlKey || keys.metaKey) return;
    const column = dayOfWeek(day, locale);
    const next =
      keys.key === 'ArrowRight'
        ? addDays(day, side)
        : keys.key === 'ArrowLeft'
          ? addDays(day, -side)
          : keys.key === 'ArrowDown'
            ? addDays(day, 7)
            : keys.key === 'ArrowUp'
              ? addDays(day, -7)
              : keys.key === 'Home'
                ? addDays(day, -column)
                : keys.key === 'End'
                  ? addDays(day, 6 - column)
                  : keys.key === 'PageUp'
                    ? addMonths(day, -1)
                    : keys.key === 'PageDown'
                      ? addMonths(day, 1)
                      : null;
    if (next) {
      keys.preventDefault();
      focusDay.current = next;
      setDate(next, true);
    } else if (keys.key === 'Enter' && keys.shiftKey && canCreate) {
      keys.preventDefault();
      create({ start: day, end: day, allDay: true });
    }
  };

  return (
    <div ref={grid} role="grid" aria-label={formatDay(date, locale, { month: 'long', year: 'numeric' })} className="flex flex-col gap-(--cut,2px)">
      <div role="row" className="grid grid-cols-7 gap-(--cut,2px)">
        {Array.from({ length: 7 }, (_, index) => addDays(first, index)).map((day) => (
          <div key={day} role="columnheader" className="truncate px-2 text-xs text-muted-foreground">
            <span aria-hidden="true">{formatDay(day, locale, { weekday: 'short' })}</span>
            <span className="sr-only">{formatDay(day, locale, { weekday: 'long' })}</span>
          </div>
        ))}
      </div>
      <div role="rowgroup" className="flex flex-col gap-(--cut,2px)">
        {Array.from({ length: weeks }, (_, week) => {
          const days = Array.from({ length: 7 }, (_, index) => addDays(first, week * 7 + index));
          const { shown, hidden } = fitLanes(packLanes(events, days, kept ?? undefined), 7, maxPerDay);
          return (
            <div key={days[0]} role="row" className="grid grid-cols-7 gap-(--cut,2px)">
              {days.map((day, column) => {
                const outside = !day.startsWith(month);
                const isToday = current !== null && day === dayOf(current);
                const over = target && day >= target.first && day <= target.last;
                return (
                  <div
                    key={day}
                    role="gridcell"
                    aria-current={isToday ? 'date' : undefined}
                    data-drop="day"
                    data-day={day}
                    data-outside={outside || undefined}
                    data-target={over || undefined}
                    onPointerDown={canCreate ? draw : undefined}
                    className={cn(
                      'relative min-w-0 rounded-cut border border-transparent bg-card [transition:background-color_100ms_ease]',
                      'data-outside:bg-[color-mix(in_oklab,var(--color-card)_25%,var(--color-background))] data-target:bg-accent forced-colors:border-[CanvasText]',
                      week === 0 && column === 0 && 'rounded-ss-xl',
                      week === 0 && column === 6 && 'rounded-se-xl',
                      week === weeks - 1 && column === 0 && 'rounded-es-xl',
                      week === weeks - 1 && column === 6 && 'rounded-ee-xl',
                    )}
                    style={{ height: HEAD + maxPerDay * LANE + 2 }}
                  >
                    <button
                      type="button"
                      data-slot="event-calendar-day-number"
                      data-day={day}
                      tabIndex={day === date ? 0 : -1}
                      aria-label={formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      onClick={() => openDay(day)}
                      onKeyDown={(keys) => onKeyDown(keys, day)}
                      className={cn(
                        'sn-press sn-focus absolute inset-s-1 top-1 grid h-6 min-w-6 cursor-pointer place-items-center rounded-md border border-transparent px-1 text-xs font-medium tabular-nums',
                        isToday
                          ? 'rounded-full bg-foreground text-background forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none'
                          : cn('hover:bg-accent', outside && 'text-muted-foreground'),
                      )}
                    >
                      {formatDay(day, locale, { day: 'numeric' })}
                    </button>
                    {shown
                      .filter((bar) => bar.start === column)
                      .map((bar) => (
                        <BarChip key={bar.event.id} bar={bar} top={HEAD - 2 + bar.lane * LANE} />
                      ))}
                    {hidden[column] ? (
                      <MoreEvents day={day} count={hidden[column]!} top={HEAD - 2 + (maxPerDay - 1) * LANE} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {events.length === 0 ? <p className="sr-only">{text.nothing}</p> : null}
    </div>
  );
}

/** The link on a full day. It lists everything that day holds. */
function MoreEvents({ day, count, top }: { day: DateString; count: number; top: number }) {
  const { locale, text, events, select } = useCalendarState();
  const name = formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const all = packLanes(events, [day]);
  return (
    <Popover>
      <PopoverTrigger
        aria-label={fillLabel(locale, text.moreOn, { count, day: name })}
        className="sn-press sn-focus absolute inset-x-0.5 z-1 h-[22px] cursor-pointer truncate rounded-md border border-transparent px-1.5 text-start text-xs font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        style={{ top }}
      >
        <bdi>{fillLabel(locale, text.more, { count })}</bdi>
      </PopoverTrigger>
      <PopoverContent align="start">
        <PopoverTitle className="mb-2 text-sm">{name}</PopoverTitle>
        <ul className="sn-cut-y">
          {all.map(({ event }) => (
            <li key={event.id} className={cn('rounded-lg', toneOf(event), fill)}>
              <button type="button" className="sn-focus-inset flex w-full cursor-pointer items-center gap-2 rounded-[inherit] px-2 py-1.5 text-start text-sm" onClick={() => select(event)}>
                <Dot />
                <span className="min-w-0 flex-1 truncate font-medium">
                  <bdi>{event.title}</bdi>
                </span>
                <bdi className="shrink-0 text-xs tabular-nums">{isAllDay(event) ? text.allDay : timeText(event.start, locale)}</bdi>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/* ---------------------------------------------------------------------------
 * Week and day.
 * ------------------------------------------------------------------------- */

function TimeView({ date }: { date: DateString }) {
  const { locale, text, events, shown, current, dayStart, dayEnd, working, drag, views, canCreate, setDate, setView, create, draw } =
    useCalendarState();
  const scroller = useRef<HTMLDivElement>(null);
  const days = periodOf(shown, date, locale);
  const { shown: bars } = fitLanes(packLanes(events.filter(inLane), days), days.length, Number.MAX_SAFE_INTEGER);
  const lanes = bars.reduce((most, bar) => Math.max(most, bar.lane + 1), 0);
  const hours = Array.from({ length: (dayEnd - dayStart) / 60 }, (_, index) => dayStart / 60 + index);
  const height = hours.length * HOUR;
  const target = targetOf(drag);
  const top = (minutes: number): number => ((minutes - dayStart) / 60) * HOUR;
  const columns = 'grid grid-cols-[3.5rem_repeat(var(--days),minmax(0,1fr))] gap-x-(--cut,2px)';

  // Opens where the working day starts, or earlier so that the first event is not cut in half.
  useLayoutEffect(() => {
    const earliest = Math.min(working.start, ...days.flatMap((day) => segmentsOn(events, day).map((item) => item.from)));
    if (scroller.current) scroller.current.scrollTop = ((earliest - dayStart) / 60) * HOUR - 8;
    // Only when it first appears: later it stays where the person left it.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** The part of a timed event or a drawing that falls on a day, as a box. */
  const block = (start: string, end: string, day: DateString): CSSProperties | null => {
    const offset = daysBetween(day, dayOf(start)) * DAY_MINUTES;
    const from = Math.max(0, offset + minutesOf(start));
    const to = Math.min(DAY_MINUTES, daysBetween(day, dayOf(end)) * DAY_MINUTES + minutesOf(end));
    return to > from ? { top: top(from), height: top(to) - top(from) - 2 } : null;
  };

  return (
    <div style={{ '--days': days.length } as CSSProperties} className="flex flex-col gap-(--cut,2px)">
      <div className={columns}>
        <span />
        {days.map((day) => {
          const isToday = current !== null && day === dayOf(current);
          return (
            <button
              key={day}
              type="button"
              data-slot="event-calendar-day-number"
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${formatDay(day, locale, { weekday: 'short' })} ${formatDay(day, locale, { day: 'numeric' })}, ${formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long' })}`}
              onClick={() => {
                setDate(day, true);
                if (views.includes('day')) setView('day');
              }}
              onKeyDown={(keys) => {
                if (keys.key !== 'Enter' || !keys.shiftKey || !canCreate) return;
                keys.preventDefault();
                create({ start: stamp(day, working.start), end: stamp(day, working.start + 60), allDay: false });
              }}
              className="sn-press sn-focus flex cursor-pointer flex-wrap items-center justify-center gap-x-1 rounded-lg border border-transparent py-1 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <span className="truncate">{formatDay(day, locale, { weekday: 'short' })}</span>
              {/* Read as two words, the way they look. */}{' '}
              <span
                className={cn(
                  'grid h-6 min-w-6 place-items-center rounded-full border border-transparent px-1 font-semibold tabular-nums',
                  isToday
                    ? 'bg-foreground text-background forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none'
                    : 'text-foreground',
                )}
              >
                {formatDay(day, locale, { day: 'numeric' })}
              </span>
            </button>
          );
        })}
      </div>

      {lanes > 0 || canCreate ? (
        <div className={columns} data-slot="event-calendar-all-day">
          <span className="self-center pe-1 text-end text-xs text-muted-foreground">{text.allDay}</span>
          {days.map((day, column) => (
            <div
              key={day}
              data-drop="day"
              data-day={day}
              data-target={(target && day >= target.first && day <= target.last && (drag?.kind !== 'move' || inLane(drag.draft))) || undefined}
              onPointerDown={canCreate ? draw : undefined}
              className={cn(
                'relative min-w-0 rounded-cut border border-transparent bg-card data-target:bg-accent forced-colors:border-[CanvasText]',
                column === 0 && 'rounded-s-lg',
                column === days.length - 1 && 'rounded-e-lg',
              )}
              style={{ height: Math.max(1, lanes) * LANE + 4 }}
            >
              {bars
                .filter((bar) => bar.start === column)
                .map((bar) => (
                  <BarChip key={bar.event.id} bar={bar} top={1 + bar.lane * LANE} />
                ))}
            </div>
          ))}
        </div>
      ) : null}

      <div
        ref={scroller}
        data-slot="event-calendar-scroller"
        role="region"
        aria-label={text.hours}
        tabIndex={0}
        className="sn-focus-inset max-h-144 overflow-y-auto overscroll-contain rounded-xl"
      >
        <div className={columns}>
          <div aria-hidden="true" className="relative" style={{ height }}>
            {hours.map((hour, index) => (
              <span key={hour} className="absolute inset-e-1 text-xs whitespace-nowrap text-muted-foreground tabular-nums" style={{ top: index * HOUR + (index ? -8 : 0) }}>
                {/* Its own direction, so “7 AM” is not turned round on a right-to-left page. */}
                <bdi>{timeText(stamp(date, hour * 60), locale)}</bdi>
              </span>
            ))}
          </div>
          {days.map((day) => {
            const weekday = dayOfWeek(day, 'en-GB') + 1;
            const placed = packColumns(segmentsOn(events, day), (22 / HOUR) * 60);
            const preview = drag?.kind === 'move' && !inLane(drag.draft) ? block(drag.draft.start, drag.draft.end, day) : null;
            const drawing = drag?.kind === 'create' && !drag.range.allDay ? block(drag.range.start, drag.range.end, day) : null;
            const nowAt = current && dayOf(current) === day ? minutesOf(current) : null;
            return (
              <div
                key={day}
                role="group"
                aria-label={formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long' })}
                data-drop="time"
                data-day={day}
                onPointerDown={canCreate ? draw : undefined}
                className="relative min-w-0"
                style={{ height }}
              >
                <div aria-hidden="true" className="flex flex-col gap-px">
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className={cn(
                        // Contrast themes draw every border. Here only the line under each hour is wanted.
                        'rounded-cut border border-transparent forced-colors:border-[Canvas] forced-colors:border-b-[GrayText] forced-colors:forced-color-adjust-none',
                        working.days.includes(weekday) && hour * 60 >= working.start && hour * 60 < working.end ? 'bg-card' : shade,
                      )}
                      style={{ height: HOUR - 1 }}
                    />
                  ))}
                </div>
                {placed.map((item) => (
                  <EventChip
                    key={item.event.id}
                    event={item.event}
                    place="block"
                    startsBefore={false}
                    endsAfter={item.endsAfter}
                    className={cn('@container/event', item.column > 0 && 'border-card')}
                    style={{
                      top: top(item.from),
                      height: Math.max(22, top(item.to) - top(item.from) - 2),
                      insetInlineStart: `calc(${(item.column / item.columns) * 100}% + 1px)`,
                      width: `calc(${(item.span / item.columns) * 100}% - 2px)`,
                    }}
                  >
                    {/* Where events share a day there is little width: the title wraps and the time, which the place shows, makes way. */}
                    <span title={item.event.title} className={cn('flex min-w-0 flex-1 flex-col', item.to - item.from > 30 && 'py-1')}>
                      <span dir="auto" className="truncate text-start leading-4 font-medium @max-[4.5rem]/event:whitespace-normal @max-[4.5rem]/event:wrap-anywhere">{item.event.title}</span>
                      {item.to - item.from >= 45 ? <span dir="auto" className="truncate text-start leading-4 tabular-nums @max-[4.5rem]/event:hidden">{timeText(item.event.start, locale)}</span> : null}
                    </span>
                  </EventChip>
                ))}
                {preview ? (
                  <div aria-hidden="true" data-slot="event-calendar-preview" className="pointer-events-none absolute inset-x-px z-10 rounded-md border-2 border-ring" style={preview} />
                ) : null}
                {drawing && drag?.kind === 'create' ? (
                  <div
                    aria-hidden="true"
                    data-slot="event-calendar-drawing"
                    className="pointer-events-none absolute inset-x-px z-10 rounded-md border border-transparent bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground"
                    style={drawing}
                  >
                    <bdi>{timeText(drag.range.start, locale)}</bdi>
                  </div>
                ) : null}
                {nowAt !== null && nowAt >= dayStart && nowAt <= dayEnd ? (
                  <div aria-hidden="true" data-slot="event-calendar-now" className="pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-px bg-foreground forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none" style={{ top: top(nowAt) }}>
                    <span className="absolute inset-s-0 -top-[3px] size-2 rounded-full bg-inherit" />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Agenda.
 * ------------------------------------------------------------------------- */

function AgendaView({ date }: { date: DateString }) {
  const { locale, text, events, view, current, select } = useCalendarState();
  const days = periodOf(view === 'week' ? 'week' : 'month', date, locale);
  const list = days
    .map((day) => ({
      day,
      items: events
        .filter((event) => {
          const { first, last } = daysOf(event);
          return first <= day && last >= day;
        })
        .sort((a, b) => Number(isAllDay(b)) - Number(isAllDay(a)) || a.start.localeCompare(b.start)),
    }))
    .filter((group) => group.items.length);

  if (!list.length) return <p className="rounded-xl bg-card px-4 py-10 text-center text-sm text-muted-foreground">{text.nothing}</p>;

  return (
    <ol className="flex flex-col gap-3">
      {list.map(({ day, items }) => {
        const isToday = current !== null && day === dayOf(current);
        return (
          <li key={day} className="flex gap-3">
            <h3 aria-current={isToday ? 'date' : undefined} className="flex w-11 shrink-0 flex-col items-center pt-1 text-xs font-normal text-muted-foreground">
              <span className="sr-only">{formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              <span aria-hidden="true">{formatDay(day, locale, { weekday: 'short' })}</span>
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-8 place-items-center rounded-full border border-transparent text-base font-semibold tabular-nums',
                  isToday ? 'bg-foreground text-background' : 'text-foreground',
                )}
              >
                {formatDay(day, locale, { day: 'numeric' })}
              </span>
            </h3>
            <ul className="sn-cut-y min-w-0 flex-1 overflow-clip rounded-xl">
              {items.map((event) => {
                const { first, last } = daysOf(event);
                const all = isAllDay(event) || (first < day && last > day);
                return (
                  <li key={event.id} data-event-id={event.id} className={cn('rounded-cut bg-card', toneOf(event))}>
                    <button
                      type="button"
                      onClick={() => select(event)}
                      className="sn-focus-inset flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-[inherit] border border-transparent px-3 py-2 text-start text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <Dot />
                      <span className="min-w-0 flex-1 font-medium wrap-anywhere">{event.title}</span>
                      <span className="shrink-0 text-end text-xs tabular-nums">
                        <bdi>{all ? text.allDay : timeText(day === first ? event.start : event.end, locale)}</bdi>
                      </span>
                      <span className="sr-only">{`, ${whenText(event, locale)}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

export { EventCalendar, EventCalendarContent, EventCalendarToolbar };
