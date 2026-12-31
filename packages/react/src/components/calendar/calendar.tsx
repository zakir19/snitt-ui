'use client';

import {
  CalendarDate,
  GregorianCalendar,
  endOfMonth,
  getDayOfWeek,
  isSameMonth,
  startOfMonth,
  toCalendar,
} from '@internationalized/date';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
// One entry point: separate ones can load React Aria twice in some bundlers.
import {
  Button as AriaButton,
  Calendar as AriaCalendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarMonthPicker,
  CalendarStateContext,
  CalendarYearPicker,
  I18nProvider,
  ListBox,
  ListBoxItem,
  RangeCalendar as AriaRangeCalendar,
  RangeCalendarStateContext,
  type CalendarCellRenderProps,
} from 'react-aria-components';
import { flushSync } from 'react-dom';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { toCalendarDate, type DateRange, type DateString } from '../../lib/dates.ts';
import { dateFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { MonthSlide } from './month-slide.tsx';
import { CalendarRepeatContext } from './repeat.ts';

export type CalendarMode = 'single' | 'multiple' | 'range';

export type WeekDay = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

/** One day, a list of days or a range, depending on the mode. `null` is nothing chosen. */
export type CalendarValue<Mode extends CalendarMode> = Mode extends 'multiple'
  ? DateString[]
  : Mode extends 'range'
    ? DateRange | null
    : DateString | null;

export interface CalendarPreset<Mode extends CalendarMode = CalendarMode> {
  /** What the button says, such as “Next week”. */
  label: string;
  /** What choosing it selects. */
  value: NonNullable<CalendarValue<Mode>>;
}

const defaultLabels = defineLabels({
  presets: 'Quick picks',
  picker: 'Month and year',
  month: 'Month',
  year: 'Year',
  changeMonth: '{month}, change month and year',
  week: 'Week {week}',
});

export type CalendarLabels = Partial<typeof defaultLabels>;

export interface CalendarProps<Mode extends CalendarMode = CalendarMode> {
  /**
   * `single` picks a day, `multiple` any number of days, `range` a first and a
   * last day.
   * @default 'single'
   */
  mode?: Mode;
  /** The chosen day, days or range, when you hold it yourself. */
  value?: NoInfer<CalendarValue<Mode>>;
  /** The starting choice when the calendar holds it. */
  defaultValue?: NoInfer<CalendarValue<Mode>>;
  /** Called with the new choice. A range is reported when both ends are set. */
  onValueChange?: (value: CalendarValue<Mode>) => void;
  /** The first day that can be chosen, as `2026-06-10`. */
  min?: DateString;
  /** The last day that can be chosen. */
  max?: DateString;
  /** Days that are taken. They stay reachable by keyboard and are struck through. */
  isUnavailable?: (day: DateString) => boolean;
  /**
   * How many months sit side by side. They stack on a narrow screen.
   * @default 1
   */
  months?: 1 | 2 | 3;
  /** The month to open on: any day in it. Left out, it is the month of the value, or of today. */
  defaultMonth?: DateString;
  /** Called with the first day of the first month on show, for loading prices or bookings. */
  onMonthChange?: (month: DateString) => void;
  /** Choices beside the grid. Each one selects and shows its days. */
  presets?: readonly CalendarPreset<NoInfer<Mode>>[];
  /** Something small under the day number: a price, a count, a dot. Text is also read out. */
  renderDay?: (day: DateString) => ReactNode;
  /** What to read out for a day, when `renderDay` draws something that is not text, such as a dot. */
  describeDay?: (day: DateString) => string;
  /**
   * Shows the number of each week at the start of its row.
   * @default false
   */
  weekNumbers?: boolean;
  /** Which day starts the week. Left out, the locale decides. */
  firstDayOfWeek?: WeekDay;
  /** Sits under the calendar, cut off from it. */
  footer?: ReactNode;
  /** Says what is wrong with the choice and how to fix it. */
  errorMessage?: ReactNode;
  /**
   * Turns every day off.
   * @default false
   */
  disabled?: boolean;
  /**
   * Shows the choice without letting it change.
   * @default false
   */
  readOnly?: boolean;
  /**
   * Moves focus to the chosen day, or to today, when it appears.
   * @default false
   */
  autoFocus?: boolean;
  /** Names the calendar, such as “Delivery day”. */
  'aria-label'?: string;
  /** Names the calendar by another element. */
  'aria-labelledby'?: string;
  /** Replaces the built-in texts. */
  labels?: CalendarLabels;
  className?: string;
}

/** Days are chosen here and nowhere else, so both kinds of calendar share this. */
type State = NonNullable<React.ContextType<typeof RangeCalendarStateContext>>;
type AnyState = State | NonNullable<React.ContextType<typeof CalendarStateContext>>;

function useCalendarSharedState(): AnyState {
  const single = use(CalendarStateContext);
  const range = use(RangeCalendarStateContext);
  return (single ?? range) as AnyState;
}

/** The month as a heading. Calendars with eras, such as the Japanese one, need to say which. */
function monthTitle(month: CalendarDate, locale: string): string {
  const calendar = month.calendar.identifier;
  return dateFormat(locale, {
    month: 'long',
    year: 'numeric',
    calendar,
    era: calendar === 'japanese' ? 'long' : undefined,
    timeZone: 'UTC',
  }).format(month.toDate('UTC'));
}

/** Weeks counted the ISO way: the week a Thursday falls in belongs to that Thursday's year. */
function weekNumber(rowStart: CalendarDate): number {
  const start = getDayOfWeek(rowStart, 'en-US', 'sun');
  const thursday = toCalendar(rowStart.add({ days: (4 - start + 7) % 7 }), new GregorianCalendar());
  return Math.floor(thursday.compare(new CalendarDate(thursday.year, 1, 1)) / 7) + 1;
}

interface DayProps {
  cell: CalendarCellRenderProps;
  range: boolean;
  today: boolean;
  extra: ReactNode;
  /** Show the days of the months on either side, faintly. */
  outside: boolean;
}

/** Text is drawn by the stylesheet and said by the day's name, so it is not there twice. */
const asText = (extra: ReactNode): string | undefined =>
  typeof extra === 'string' || typeof extra === 'number' ? String(extra) : undefined;

/** The inside of a day. The ink is a layer of its own, so it can come loose under the number. */
function Day({ cell, range, today, extra, outside }: DayProps) {
  const { isSelected, isSelectionStart: start, isSelectionEnd: end, isOutsideMonth, isHovered } = cell;
  const middle = range && isSelected && !start && !end;
  return (
    <>
      <span
        aria-hidden="true"
        data-slot="calendar-ink"
        className={cn(
          'pointer-events-none absolute inset-0 -z-1 border border-transparent opacity-0',
          'transition-[opacity,scale,border-radius,background-color] duration-100 ease-out motion-reduce:transition-[opacity,background-color]',
          isSelected ? 'opacity-100 [transition:opacity_90ms_linear,scale_var(--spring-loose),border-radius_var(--spring-loose),background-color_120ms_ease] motion-reduce:[transition:opacity_120ms,background-color_120ms]' : 'scale-60 motion-reduce:scale-100',
          !isSelected && isHovered && 'bg-accent',
          middle
            ? 'rounded-cut bg-primary in-[td:first-child]:rounded-s-lg in-[td:last-child]:rounded-e-lg'
            : 'bg-primary',
          !middle && !range && 'rounded-loose',
          range && !middle && 'rounded-lg',
          range && start && !end && 'rounded-s-loose rounded-e-cut',
          range && end && !start && 'rounded-s-cut rounded-e-loose',
          range && start && end && 'rounded-loose',
          isSelected && 'forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none',
        )}
      />
      <span
        data-slot="calendar-day-number"
        className={cn(today && 'font-semibold underline decoration-2 underline-offset-4')}
      >
        {isOutsideMonth && !outside ? '' : cell.formattedDate}
      </span>
      {extra !== undefined ? (
        <span
          data-slot="calendar-day-extra"
          data-text={asText(extra)}
          className={cn(
            'h-3 max-w-full truncate text-[0.625rem] leading-3 before:content-[attr(data-text)]',
            !isSelected && 'text-muted-foreground',
          )}
        >
          {asText(extra) === undefined ? extra : null}
        </span>
      ) : null}
    </>
  );
}

interface PickerProps {
  month: CalendarDate;
  labels: typeof defaultLabels;
  onClose: () => void;
  /** With several months, puts the chosen one under the heading that was pressed. */
  onShow: ((date: CalendarDate) => void) | undefined;
}

const optionStyles =
  'sn-focus-inset flex min-h-8 cursor-pointer items-center justify-center rounded-lg border border-transparent tabular-nums select-none data-disabled:cursor-not-allowed data-disabled:text-muted-foreground data-disabled:line-through data-hovered:bg-accent data-selected:sn-loose data-selected:bg-foreground data-selected:text-background';

/** Years in a column, months beside them. Both are one press away. */
function Picker({ month, labels, onClose, onShow }: PickerProps) {
  const state = useCalendarSharedState();
  // The chosen year opens in the middle of its column, not somewhere below it. The
  // list builds its rows after mounting, so the row itself says when it is there.
  const centred = useRef(false);
  const centre = useCallback((row: HTMLElement | null) => {
    const list = row?.closest<HTMLElement>('[data-slot="calendar-years"]');
    if (!row || !list || centred.current) return;
    centred.current = true;
    list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
  }, []);

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    // Only this layer closes. A popover around the calendar stays open.
    event.preventDefault();
    event.stopPropagation();
    onClose();
  };

  const min = state.minValue ? toCalendarDate(state.minValue.toString().slice(0, 10)) : undefined;
  const max = state.maxValue ? toCalendarDate(state.maxValue.toString().slice(0, 10)) : undefined;

  return (
    <div
      role="group"
      aria-label={labels.picker}
      data-slot="calendar-picker"
      onKeyDown={onKeyDown}
      className="absolute inset-0 flex gap-(--cut,2px) transition-opacity delay-50 duration-120 starting:opacity-0"
    >
      <CalendarYearPicker visibleYears={201} format={{ year: 'numeric' }}>
        {({ items, value, onChange }) => (
          <ListBox
            aria-label={labels.year}
            data-slot="calendar-years"
            selectionMode="single"
            disallowEmptySelection
            escapeKeyBehavior="none"
            selectedKeys={[value]}
            onSelectionChange={(keys) => {
              if (keys === 'all') return;
              for (const key of keys) {
                const year = items.find((item) => item.id === key);
                if (onShow && year) onShow(year.date);
                else onChange(key);
              }
            }}
            items={items}
            dependencies={[value]}
            className="relative flex min-w-18 shrink-0 flex-col gap-px overflow-y-auto overscroll-contain rounded-lg bg-muted p-1"
          >
            {(item) => (
              <ListBoxItem
                ref={item.id === value ? centre : undefined}
                id={item.id}
                textValue={item.formatted}
                className={cn(optionStyles, 'shrink-0 px-2 whitespace-nowrap')}
              >
                {item.formatted}
              </ListBoxItem>
            )}
          </ListBox>
        )}
      </CalendarYearPicker>
      <CalendarMonthPicker format="short">
        {({ items, value, onChange }) => (
          <ListBox
            aria-label={labels.month}
            data-slot="calendar-months"
            layout="grid"
            autoFocus
            selectionMode="single"
            disallowEmptySelection
            escapeKeyBehavior="none"
            selectedKeys={[value]}
            items={items}
            dependencies={[value, month.year]}
            disabledKeys={items
              .filter(
                ({ date }) =>
                  (min && endOfMonth(date).compare(min) < 0) || (max && startOfMonth(date).compare(max) > 0),
              )
              .map(({ id }) => id)}
            className="grid min-w-0 flex-1 auto-rows-fr grid-cols-3 gap-px"
          >
            {(item) => (
              <ListBoxItem
                id={item.id}
                textValue={item.formatted}
                className={cn(optionStyles, 'h-10 self-center')}
                onPress={() => {
                  if (onShow) onShow(item.date);
                  else onChange(item.id);
                  onClose();
                }}
              >
                {item.formatted}
              </ListBoxItem>
            )}
          </ListBox>
        )}
      </CalendarMonthPicker>
    </div>
  );
}

interface MonthProps {
  index: number;
  count: number;
  range: boolean;
  weekNumbers: boolean;
  renderDay: ((day: DateString) => ReactNode) | undefined;
  describeDay: ((day: DateString) => string) | undefined;
  labels: typeof defaultLabels;
}

/** One month: its heading, the weekdays and the days. */
function Month({ index, count, range, weekNumbers, renderDay, describeDay, labels }: MonthProps) {
  const state = useCalendarSharedState();
  const locale = useLocale();
  const hydrated = useHydrated();
  const [picking, setPicking] = useState(false);
  const titleButton = useRef<HTMLButtonElement>(null);
  const month = startOfMonth(state.visibleRange.start.add({ months: index }));
  const title = monthTitle(month, locale);
  const latest = useRef(state);
  useLayoutEffect(() => {
    latest.current = state;
  });
  /**
   * The state only moves as far as the focused day needs, which would put a
   * picked month under whichever heading happens to be nearest.
   */
  const show = (date: CalendarDate): void => {
    const start = startOfMonth(date).subtract({ months: index });
    const ahead = Math.round(start.compare(latest.current.visibleRange.start) / 30.44);
    if (Math.abs(ahead) >= count) {
      flushSync(() => latest.current.setFocusedDate(ahead > 0 ? start : start.add({ months: count - 1 })));
    } else {
      for (let step = 0; step < Math.abs(ahead); step += 1) {
        flushSync(() => (ahead > 0 ? latest.current.focusNextPage() : latest.current.focusPreviousPage()));
      }
    }
    // The list reads the focused day, so it belongs in this month.
    latest.current.setFocusedDate(startOfMonth(date));
  };

  const firstRow = state.getDatesInWeek(0, month);
  const short = dateFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const long = firstRow.map((day) => (day ? short.format(day.toDate('UTC')) : ''));
  // Some languages have no short weekday names, and a full one does not fit a day.
  const narrow = long.some((name) => name.length > 4);
  const weekdays = narrow
    ? firstRow.map((day) => (day ? dateFormat(locale, { weekday: 'narrow', timeZone: 'UTC' }).format(day.toDate('UTC')) : ''))
    : long;

  const isUnavailable = (date: CalendarDate): boolean => state.isCellUnavailable(date);

  const close = (): void => {
    setPicking(false);
    titleButton.current?.focus({ preventScroll: true });
  };

  const arrow = cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'relative shrink-0 sn-target', picking && 'invisible');

  return (
    <div
      data-slot="calendar-month"
      className={cn('flex max-w-full flex-col gap-2', weekNumbers ? 'w-[calc(7*var(--day)+1.75rem)]' : 'w-[calc(7*var(--day))]')}
    >
      <div data-slot="calendar-header" className="flex items-center gap-1">
        {index === 0 ? (
          <AriaButton slot="previous" data-slot="calendar-previous" className={arrow}>
            <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
          </AriaButton>
        ) : (
          <span aria-hidden="true" className="size-8 shrink-0" />
        )}
        <div className="flex min-w-0 flex-1 justify-center">
          <button
            ref={titleButton}
            type="button"
            data-slot="calendar-title"
            aria-expanded={picking}
            aria-label={fillLabel(locale, labels.changeMonth, { month: title })}
            disabled={state.isDisabled}
            onClick={() => {
              // The list reads the focused day, which may be in the month beside this one.
              if (!picking && !isSameMonth(state.focusedDate, month)) state.setFocusedDate(month);
              setPicking((open) => !open);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || !picking) return;
              event.preventDefault();
              event.stopPropagation();
              setPicking(false);
            }}
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'relative min-w-0 gap-1 px-2 font-semibold sn-target')}
          >
            <span data-slot="calendar-title-text" className="truncate">
              {title}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className={cn('size-3.5! text-muted-foreground [transition:rotate_var(--spring-press)] motion-reduce:transition-none', picking && 'rotate-180')}
            />
          </button>
        </div>
        {index === count - 1 ? (
          <AriaButton slot="next" data-slot="calendar-next" className={arrow}>
            <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
          </AriaButton>
        ) : (
          <span aria-hidden="true" className="size-8 shrink-0" />
        )}
      </div>

      <div className="relative">
        {/* The days are out of the way before the list is readable, so the two never lie on each other. */}
        <div className={cn('transition-[opacity,visibility] duration-150', picking && 'invisible opacity-0 duration-60')}>
          {/* The cells say their whole date, so these are only for the eye. */}
          <div aria-hidden="true" data-slot="calendar-weekdays" className={cn('grid grid-cols-7', weekNumbers && 'ps-7')}>
            {weekdays.map((name, day) => (
              <span key={day} className="truncate pb-1 text-center text-xs text-muted-foreground">
                {name}
              </span>
            ))}
          </div>
          <MonthSlide at={month.toString()}>
            <div className={cn(weekNumbers && 'relative ps-7')}>
              {weekNumbers ? (
                <div aria-hidden="true" data-slot="calendar-weeks" className="absolute inset-s-0 top-0 w-6">
                  {Array.from({ length: 6 }, (_, row) => {
                    const start = state.getDatesInWeek(row, month)[0];
                    return (
                      <span
                        key={row}
                        data-slot="calendar-week"
                        className="grid h-(--day) place-items-center text-xs text-muted-foreground tabular-nums"
                      >
                        {start ? weekNumber(toCalendarDate(start.toString())) : null}
                      </span>
                    );
                  })}
                </div>
              ) : null}
              <CalendarGrid
                offset={{ months: index }}
                data-slot="calendar-grid"
                className="w-full table-fixed border-collapse"
              >
                <CalendarGridBody>
                  {(date) => {
                    const day = date.toString();
                    const outsideMonth = date.month !== month.month;
                    // Nothing to sell on a day that cannot be chosen.
                    const beyond =
                      (state.minValue != null && date.compare(state.minValue) < 0) ||
                      (state.maxValue != null && date.compare(state.maxValue) > 0);
                    const shown = !outsideMonth && !beyond && !isUnavailable(date);
                    const extra = renderDay ? ((shown && renderDay(day)) || '') : undefined;
                    const said = [
                      shown ? (describeDay?.(day) ?? asText(extra)) : undefined,
                      weekNumbers && firstRow[0] && date.compare(firstRow[0]) % 7 === 0
                        ? fillLabel(locale, labels.week, { week: weekNumber(toCalendarDate(day)) })
                        : undefined,
                    ].filter(Boolean);
                    return (
                      <CalendarCell
                        date={date}
                        data-slot="calendar-day"
                        render={(dom) => (
                          <div {...dom} aria-label={[dom['aria-label'], ...said].join(', ')} />
                        )}
                        className={cn(
                          // React Aria knows whether the keyboard moved here. The browser guesses wrong when
                          // focus follows the pointer through a range, and would ring every day it passes.
                          'outline-0 data-focus-visible:z-1 data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-ring data-focus-visible:outline-solid',
                          'relative isolate m-px flex h-[calc(var(--day)-2px)] cursor-pointer flex-col items-center justify-center rounded-lg text-sm leading-4 tabular-nums select-none',
                          '[transition:scale_var(--spring-press),color_80ms_linear] data-pressed:scale-90 data-pressed:duration-75 motion-reduce:transition-none motion-reduce:data-pressed:scale-100',
                          // A single month is filled out by its neighbours. Side by side they would show a day twice.
                          count > 1 && 'data-outside-month:invisible',
                          'data-disabled:cursor-default data-disabled:text-muted-foreground',
                          'data-unavailable:cursor-not-allowed data-unavailable:text-muted-foreground data-unavailable:**:data-[slot=calendar-day-number]:line-through',
                          'data-selected:text-primary-foreground',
                          'forced-colors:data-selected:text-[HighlightText] forced-colors:data-selected:forced-color-adjust-none',
                        )}
                      >
                        {(cell) => (
                          <Day
                            cell={cell}
                            range={range}
                            today={hydrated && cell.isToday}
                            extra={extra}
                            outside={count === 1}
                          />
                        )}
                      </CalendarCell>
                    );
                  }}
                </CalendarGridBody>
              </CalendarGrid>
            </div>
          </MonthSlide>
        </div>
        {picking ? <Picker month={month} labels={labels} onClose={close} onShow={count > 1 ? show : undefined} /> : null}
      </div>
    </div>
  );
}

interface BodyProps<Mode extends CalendarMode> extends Pick<
  CalendarProps<Mode>,
  'presets' | 'renderDay' | 'describeDay' | 'footer' | 'errorMessage' | 'onMonthChange'
> {
  months: number;
  range: boolean;
  weekNumbers: boolean;
  labels: typeof defaultLabels;
  current: CalendarValue<Mode>;
  choose: (value: CalendarValue<Mode>) => void;
  locked: boolean;
  /** The last choice made in this calendar, as JSON. */
  picked: RefObject<string | undefined>;
}

/** The last day of a choice, which is the one worth showing. */
function lastDay(value: DateString | DateString[] | DateRange): DateString | undefined {
  if (typeof value === 'string') return value;
  return Array.isArray(value) ? value.at(-1) : value.end;
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function Body<Mode extends CalendarMode>({
  months,
  range,
  weekNumbers,
  labels,
  presets,
  renderDay,
  describeDay,
  footer,
  errorMessage,
  onMonthChange,
  current,
  choose,
  locked,
  picked,
}: BodyProps<Mode>) {
  const state = useCalendarSharedState();
  const first = startOfMonth(state.visibleRange.start).toString();
  const reported = useRef(first);
  useEffect(() => {
    if (reported.current === first) return;
    reported.current = first;
    onMonthChange?.(first);
  }, [first, onMonthChange]);

  // A value set from outside brings its month into view. React Aria only reads it at first.
  const day = current ? lastDay(current) : undefined;
  const followed = useRef(day);
  useEffect(() => {
    if (followed.current === day) return;
    followed.current = day;
    // Chosen here, so the person is already on the month they want.
    if (picked.current === JSON.stringify(current)) return;
    picked.current = undefined;
    if (!day) return;
    const date = toCalendarDate(day);
    const { start, end } = state.visibleRange;
    if (date.compare(start) < 0 || date.compare(end) > 0) state.setFocusedDate(date);
  }, [day, current, state, picked]);

  const pick = (preset: CalendarPreset<Mode>): void => {
    if ('setAnchorDate' in state) state.setAnchorDate(null);
    choose(preset.value);
    const day = lastDay(preset.value);
    if (day) state.setFocusedDate(toCalendarDate(day));
  };

  return (
    <>
      <div className={cn('flex flex-col gap-3', presets && 'sm:flex-row')}>
        {presets?.length ? (
          <div
            role="group"
            aria-label={labels.presets}
            data-slot="calendar-presets"
            className="flex flex-wrap gap-1 max-sm:w-0 max-sm:min-w-full sm:w-32 sm:flex-col sm:flex-nowrap"
          >
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                data-slot="calendar-preset"
                aria-pressed={same(preset.value, current)}
                disabled={locked}
                onClick={() => pick(preset)}
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'sm' }),
                  'relative justify-start px-2.5 font-normal whitespace-nowrap max-sm:bg-secondary sm:w-full',
                  'aria-pressed:sn-loose aria-pressed:bg-foreground aria-pressed:text-background not-aria-disabled:hover:aria-pressed:bg-foreground not-aria-disabled:hover:aria-pressed:text-background',
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        ) : null}
        <div data-slot="calendar-months-row" className="flex min-w-0 flex-wrap justify-center gap-4">
          {Array.from({ length: months }, (_, index) => (
            <Month
              key={index}
              index={index}
              count={months}
              range={range}
              weekNumbers={weekNumbers}
              renderDay={renderDay}
              describeDay={describeDay}
              labels={labels}
            />
          ))}
        </div>
      </div>
      {errorMessage ? (
        <p data-slot="calendar-error" role="alert" className="mt-2 w-0 min-w-full text-sm text-pretty text-destructive-ink">
          {errorMessage}
        </p>
      ) : null}
      {footer ? (
        <div data-slot="calendar-footer" className="-mx-3 mt-3 w-0 min-w-[calc(100%+1.5rem)]">
          <div className="sn-slice" />
          <div className="px-3 pt-3 text-sm">{footer}</div>
        </div>
      ) : null}
    </>
  );
}

const EMPTY: DateString[] = [];

/** A month grid for choosing a day, several days or a range. Speaks in `2026-06-10`. */
function Calendar<Mode extends CalendarMode = 'single'>({
  mode,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  isUnavailable,
  months = 1,
  defaultMonth,
  onMonthChange,
  presets,
  renderDay,
  describeDay,
  weekNumbers = false,
  firstDayOfWeek,
  footer,
  errorMessage,
  disabled = false,
  readOnly = false,
  autoFocus = false,
  labels: own,
  className,
  ...props
}: CalendarProps<Mode>) {
  const locale = useLocale();
  const labels = useLabels('calendar', defaultLabels, own);
  const range = mode === 'range';
  const multiple = mode === 'multiple';

  type Value = CalendarValue<Mode>;
  const [current, setCurrent] = useControllableState<Value>({
    value,
    defaultValue: defaultValue ?? ((multiple ? EMPTY : null) as Value),
    onChange: onValueChange,
  });

  // React Aria compares values by identity in places, so the same text gives the same object.
  const key = JSON.stringify(current);
  const again = use(CalendarRepeatContext);
  const picked = useRef<string>(undefined);
  const choose = (next: Value): void => {
    const text = JSON.stringify(next);
    picked.current = text;
    if (text === key) again?.();
    setCurrent(next);
  };
  const chosen = useMemo(() => {
    const held = JSON.parse(key) as DateString | DateString[] | DateRange | null;
    if (held === null) return null;
    if (typeof held === 'string') return toCalendarDate(held);
    if (Array.isArray(held)) return held.map(toCalendarDate);
    return { start: toCalendarDate(held.start), end: toCalendarDate(held.end) };
  }, [key]);

  const shared = {
    'aria-label': props['aria-label'],
    'aria-labelledby': props['aria-labelledby'],
    minValue: min ? toCalendarDate(min) : undefined,
    maxValue: max ? toCalendarDate(max) : undefined,
    isDateUnavailable: isUnavailable ? (date: { toString(): string }) => isUnavailable(date.toString().slice(0, 10)) : undefined,
    defaultFocusedValue: defaultMonth ? toCalendarDate(defaultMonth) : undefined,
    isDisabled: disabled,
    isReadOnly: readOnly,
    autoFocus,
    isInvalid: errorMessage ? true : undefined,
    firstDayOfWeek,
    visibleDuration: { months },
    pageBehavior: 'single' as const,
    weeksInMonth: 6,
  };

  const rootClass = cn(
    'w-fit max-w-full rounded-xl bg-card p-3 text-card-foreground [--day:calc(var(--spacing)*9)] pointer-coarse:[--day:2.75rem]',
    renderDay && '[--day:2.75rem]',
    className,
  );

  const body = (
    <Body<Mode>
      months={months}
      range={range}
      weekNumbers={weekNumbers}
      labels={labels}
      presets={presets}
      renderDay={renderDay}
      describeDay={describeDay}
      footer={footer}
      errorMessage={errorMessage}
      onMonthChange={onMonthChange}
      current={current}
      choose={choose}
      picked={picked}
      locked={disabled || readOnly}
    />
  );

  return (
    <I18nProvider locale={locale}>
      {range ? (
        <AriaRangeCalendar
          {...shared}
          data-slot="calendar"
          className={rootClass}
          value={chosen as { start: CalendarDate; end: CalendarDate } | null}
          onChange={(next) =>
            choose((next ? { start: next.start.toString(), end: next.end.toString() } : null) as Value)
          }
        >
          {body}
        </AriaRangeCalendar>
      ) : multiple ? (
        <AriaCalendar<CalendarDate, 'multiple'>
          {...shared}
          selectionMode="multiple"
          data-slot="calendar"
          className={rootClass}
          value={chosen as CalendarDate[]}
          onChange={(next) => choose(next.map((day) => day.toString()).sort() as Value)}
        >
          {body}
        </AriaCalendar>
      ) : (
        <AriaCalendar<CalendarDate>
          {...shared}
          data-slot="calendar"
          className={rootClass}
          value={chosen as CalendarDate | null}
          onChange={(next) => choose((next ? next.toString() : null) as Value)}
        >
          {body}
        </AriaCalendar>
      )}
    </I18nProvider>
  );
}

export { Calendar };
