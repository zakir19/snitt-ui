'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { parseDate } from '@internationalized/date';
import { CalendarIcon } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { eachDay, formatDay, formatDayRange, type DateRange, type DateString } from '../../lib/dates.ts';
import { fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { Calendar, type CalendarPreset } from '../calendar/calendar.tsx';
import { SegmentedField, useWholeYear, type FieldSize } from '../date-field/segments.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';
import { HiddenControl, type Seen } from './hidden-control.tsx';
import {
  calendarButton,
  defaultLabels,
  land,
  PickerPopup,
  pickerFooter,
  problemWith,
  usePicker,
  type DatePickerLabels,
} from './picker.tsx';

interface SharedProps {
  /** The first day that can be chosen, as `2026-06-10`. */
  min?: DateString;
  /** The last day that can be chosen. */
  max?: DateString;
  /** Return true for a day that cannot be chosen, such as a holiday. */
  isDateUnavailable?: (date: DateString) => boolean;
  /** The month the calendar opens on while nothing is chosen: any day in it. */
  defaultMonth?: DateString;
  /**
   * Adds a button that empties the choice to the calendar.
   * @default true
   */
  clearable?: boolean;
  /**
   * Height. Match it to the buttons on the same row.
   * @default 'default'
   */
  size?: FieldSize;
  /** Whether the calendar is showing. */
  open?: boolean;
  /**
   * Whether the calendar starts open when you do not control it.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when the calendar opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Blocks all input and leaves it out of the form. */
  disabled?: boolean;
  /** Shows the value but does not let it change. */
  readOnly?: boolean;
  /** The form cannot be sent while it is empty. */
  required?: boolean;
  /** Marks it wrong. Inside a `Field` this happens by itself. */
  invalid?: boolean;
  /** The id of a form elsewhere on the page. */
  form?: string;
  /** The id a `<label htmlFor>` points to. */
  id?: string;
  /** Names it when there is no visible label. */
  'aria-label'?: string;
  /** The id of a visible label outside a `Field`. */
  'aria-labelledby'?: string;
  /** The id of a hint that is read after the name. */
  'aria-describedby'?: string;
  /** Replaces the built-in texts. */
  labels?: DatePickerLabels;
  className?: string;
}

export interface DatePickerProps extends SharedProps {
  /** The chosen day as `2026-06-10`. `null` is none. */
  value?: DateString | null;
  /** The starting day when you do not control it. */
  defaultValue?: DateString | null;
  /** Called with the new day, or `null` when it is emptied. A typed day counts once its year has four digits. */
  onValueChange?: (value: DateString | null) => void;
  /** Choices beside the calendar, such as “Next Monday”. */
  presets?: readonly CalendarPreset<'single'>[];
  /** Sends the ISO day with the surrounding form under this name. */
  name?: string;
}

export interface DateRangePickerProps extends SharedProps {
  /** The chosen first and last day. `null` is none. */
  value?: DateRange | null;
  /** The starting range when you do not control it. */
  defaultValue?: DateRange | null;
  /** Called when both days are chosen, and with `null` while one is missing. */
  onValueChange?: (value: DateRange | null) => void;
  /** Choices beside the calendar, such as “Last 30 days”. */
  presets?: readonly CalendarPreset<'range'>[];
  /** Sends the first day with the surrounding form under this name. */
  startName?: string;
  /** Sends the last day with the surrounding form under this name. */
  endName?: string;
}

/** The same choices as `DatePicker`, shown on a button instead of a field. */
export interface DatePickerButtonProps extends DatePickerProps {}

/** The same choices as `DateRangePicker`, shown on a button instead of two fields. */
export interface DateRangePickerButtonProps extends DateRangePickerProps {}

const PARTS = '[data-slot$="-parts"]';

/** Two months, and quick picks beside them, need the room to stay side by side. */
const useOneMonth = (presets: boolean): boolean => useMediaQuery(presets ? '(max-width: 719px)' : '(max-width: 639px)');

/** A date typed part by part, with a calendar that unfolds from the field. */
function DatePicker({
  value,
  defaultValue = null,
  onValueChange,
  presets,
  min,
  max,
  isDateUnavailable,
  defaultMonth,
  clearable = true,
  open,
  defaultOpen,
  onOpenChange,
  labels: own,
  className,
  ...props
}: DatePickerProps) {
  const locale = useLocale();
  const labels = useLabels('date-picker', defaultLabels, own);
  const [current, setCurrent] = useControllableState<DateString | null>({ value, defaultValue, onChange: onValueChange });
  const state = usePicker(open, defaultOpen, onOpenChange);
  const box = useRef<HTMLDivElement | null>(null);
  const [shown, type, shortYear] = useWholeYear(current, setCurrent);
  const whole = current !== null && current >= '1000' ? current : null;
  const choose = (next: DateString | null): void => {
    setCurrent(next);
    state.close();
    land(box.current, PARTS);
  };
  return (
    <SegmentedField
      {...props}
      kind="date"
      slot="date-picker"
      className={className}
      value={shown}
      setValue={type}
      resetValue={defaultValue}
      aria={{ value: shown ? parseDate(shown) : null, granularity: 'day' }}
      write={((next: { toString: () => string }) => next.toString().slice(0, 10)) as (next: never) => string}
      nativeType="date"
      min={min}
      max={max}
      problem={shortYear || problemWith(current, { min, max, isUnavailable: isDateUnavailable, labels, locale })}
      boxRef={box}
      popupSelector="[data-picker-popup]"
      end={(disabled) => (
        <PickerPopup
          state={state}
          title={labels.title}
          anchor={box}
          disabled={disabled || Boolean(props.readOnly)}
          trigger={calendarButton(whole ? fillLabel(locale, labels.change, { date: formatDay(whole, locale, { dateStyle: 'long' }) }) : labels.open)}
        >
          <Calendar
            autoFocus
            aria-label={labels.title}
            className="bg-transparent"
            value={whole}
            onValueChange={choose}
            min={min}
            max={max}
            isUnavailable={isDateUnavailable}
            defaultMonth={whole ?? defaultMonth}
            presets={presets}
            footer={pickerFooter({
              min,
              max,
              labels,
              locale,
              onClear: clearable && current ? () => choose(null) : undefined,
            })}
          />
        </PickerPopup>
      )}
    />
  );
}

/** More days than this and checking each one of a range is not worth the wait. */
const CHECKED_DAYS = 400;

const keyOf = (range: DateRange | null): string => (range ? `${range.start}/${range.end}` : '');

interface Draft {
  start: DateString | null;
  end: DateString | null;
  /** The value this was taken from, to notice when it changes from outside. */
  seen: string;
}

const draftOf = (range: DateRange | null): Draft => ({ start: range?.start ?? null, end: range?.end ?? null, seen: keyOf(range) });

/** Both ends as typed, and the range they make once there is one. */
function useRange(value: DateRange | null | undefined, defaultValue: DateRange | null, onValueChange: DateRangePickerProps['onValueChange']) {
  const [current, setCurrent] = useControllableState<DateRange | null>({ value, defaultValue, onChange: onValueChange });
  const [draft, setDraft] = useState(() => draftOf(current));
  if (draft.seen !== keyOf(current)) setDraft(draftOf(current));
  // Both ends can change in one event, as when a form is reset.
  const latest = useRef(draft);
  const held = useRef(keyOf(current));
  useLayoutEffect(() => {
    latest.current = draft;
    held.current = keyOf(current);
  });
  const edit = (change: Partial<Omit<Draft, 'seen'>>): void => {
    const next = { ...latest.current, ...change };
    const { start, end } = next;
    const range = start && end && start >= '1000' && end >= '1000' && start <= end ? { start, end } : null;
    next.seen = keyOf(range);
    latest.current = next;
    setDraft(next);
    if (held.current !== next.seen) {
      held.current = next.seen;
      setCurrent(range);
    }
  };
  return { current, draft, edit };
}

/** A first and a last day, typed or picked from two months side by side. */
function DateRangePicker({
  value,
  defaultValue = null,
  onValueChange,
  presets,
  min,
  max,
  isDateUnavailable,
  defaultMonth,
  clearable = true,
  size,
  open,
  defaultOpen,
  onOpenChange,
  labels: own,
  className,
  disabled,
  readOnly,
  required,
  invalid,
  startName,
  endName,
  form,
  id,
  ...props
}: DateRangePickerProps) {
  const locale = useLocale();
  const labels = useLabels('date-picker', defaultLabels, own);
  const { current, draft, edit } = useRange(value, defaultValue, onValueChange);
  const state = usePicker(open, defaultOpen, onOpenChange);
  const box = useRef<HTMLDivElement>(null);
  const one = useOneMonth(Boolean(presets?.length));
  const [focused, setFocused] = useState(false);

  const { start, end } = draft;
  const check = { min, max, isUnavailable: isDateUnavailable, labels, locale };
  const startProblem = problemWith(start, check);
  const endProblem = problemWith(end, check);
  const reversed = start !== null && end !== null && start >= '1000' && end >= '1000' && start > end;
  const inside =
    isDateUnavailable && current && eachDay(current).length <= CHECKED_DAYS && eachDay(current).some(isDateUnavailable);
  const problem =
    startProblem ||
    endProblem ||
    (reversed ? labels.reversed : '') ||
    (Boolean(start) !== Boolean(end) ? labels.both : '') ||
    (inside ? labels.unavailable : '');
  // Half a range is not wrong while it is still being filled in.
  const wrong = !focused && problem !== '' && (start !== null || end !== null);

  const choose = (next: DateRange | null): void => {
    edit({ start: next?.start ?? null, end: next?.end ?? null });
    state.close();
    land(box.current, PARTS);
  };

  const field = (which: 'start' | 'end', seen: Seen): ReactNode => (
    // A field of its own, so that only the whole range answers to the one around it.
    // The end is wider by the room its button takes, so both dates get the same.
    <FieldPrimitive.Root className={cn('flex min-w-0', which === 'start' ? 'flex-[1_1_0%]' : 'flex-[1_1_2rem]')}>
      <SegmentedField
        kind="date"
        slot={`date-range-${which}`}
        size={size}
        className={which === 'start' ? 'rounded-e-cut' : 'rounded-s-cut'}
        value={draft[which]}
        setValue={(next) => edit({ [which]: next })}
        resetValue={defaultValue?.[which] ?? null}
        aria={{ value: draft[which] ? parseDate(draft[which]) : null, granularity: 'day' }}
        write={((next: { toString: () => string }) => next.toString().slice(0, 10)) as (next: never) => string}
        nativeType="date"
        min={min}
        max={max}
        problem={which === 'start' ? startProblem : endProblem}
        invalid={seen.invalid || (wrong && (reversed || Boolean(inside)))}
        disabled={seen.disabled}
        readOnly={readOnly}
        required={required}
        name={which === 'start' ? startName : endName}
        form={form}
        aria-label={labels[which]}
        popupSelector="[data-picker-popup]"
        end={
          which === 'end' ? (
            <PickerPopup
              state={state}
              title={labels.rangeTitle}
              anchor={box}
              disabled={seen.disabled || Boolean(readOnly)}
              trigger={calendarButton(
                current ? fillLabel(locale, labels.change, { date: formatDayRange(current, locale, { dateStyle: 'long' }) }) : labels.open,
              )}
            >
              <Calendar
                mode="range"
                autoFocus
                aria-label={labels.rangeTitle}
                className="bg-transparent"
                months={one ? 1 : 2}
                value={current}
                onValueChange={choose}
                min={min}
                max={max}
                isUnavailable={isDateUnavailable}
                defaultMonth={current?.start ?? defaultMonth}
                presets={presets}
                footer={pickerFooter({
                  min,
                  max,
                  labels,
                  locale,
                  onClear: clearable && (start || end) ? () => choose(null) : undefined,
                })}
              />
            </PickerPopup>
          ) : null
        }
      />
    </FieldPrimitive.Root>
  );

  return (
    <HiddenControl
      value={keyOf(current)}
      id={id}
      form={form}
      required={required}
      disabled={disabled}
      invalid={invalid}
      problem={problem}
      {...props}
      onReset={() => edit({ start: defaultValue?.start ?? null, end: defaultValue?.end ?? null })}
      onFocusedChange={setFocused}
      target='[role="spinbutton"]'
    >
      {(seen) => (
        <div
          ref={box}
          role="group"
          data-slot="date-range-picker"
          aria-label={seen['aria-label'] ?? (seen['aria-labelledby'] ? undefined : labels.rangeTitle)}
          aria-labelledby={seen['aria-labelledby']}
          aria-describedby={seen['aria-describedby']}
          data-invalid={seen.invalid || wrong || undefined}
          className={cn('flex w-full min-w-0 gap-(--cut,2px)', className)}
          onFocus={seen.onFocus}
          onBlur={seen.onBlur}
        >
          {field('start', seen)}
          {field('end', seen)}
        </div>
      )}
    </HiddenControl>
  );
}

const buttonSizes: Record<FieldSize, string> = { sm: 'h-8 rounded-md', default: 'h-9', lg: 'h-11 text-base' };

interface FaceProps {
  seen: Seen;
  size: FieldSize;
  /** What is chosen, or null to say the placeholder. */
  text: string | null;
  placeholder: string;
  readOnly: boolean | undefined;
  className: string | undefined;
}

/** The button that shows what is chosen. */
function useFace({ seen, size, text, placeholder, readOnly, className }: FaceProps) {
  const textId = useId();
  const named = seen['aria-labelledby'];
  return (
    <button
      type="button"
      data-slot="date-picker-button"
      data-placeholder={text === null || undefined}
      aria-label={named || !seen['aria-label'] ? undefined : `${seen['aria-label']}, ${text ?? placeholder}`}
      // The name of the field, then what it holds.
      aria-labelledby={named ? `${named} ${textId}` : undefined}
      aria-describedby={seen['aria-describedby']}
      aria-invalid={seen.invalid || undefined}
      // Read only keeps it in the tab order, so the value can still be reached.
      aria-disabled={(readOnly && !seen.disabled) || undefined}
      data-readonly={readOnly || undefined}
      className={cn(
        buttonVariants({ variant: 'outline' }),
        'w-full min-w-0 justify-start gap-2 font-normal aria-invalid:border-destructive-edge data-popup-open:bg-accent data-readonly:bg-muted data-readonly:aria-disabled:cursor-default data-readonly:aria-disabled:opacity-100',
        buttonSizes[size],
        className,
      )}
    >
      <CalendarIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span id={textId} className={cn('min-w-0 overflow-hidden text-start', text === null && 'text-muted-foreground')}>
        <Swap value={text ?? placeholder} className="max-w-full *:first:block *:first:truncate">
          {text ?? placeholder}
        </Swap>
      </span>
    </button>
  );
}

function Face(props: FaceProps & { state: ReturnType<typeof usePicker>; title: string; children: ReactNode }) {
  const anchor = useRef<HTMLDivElement>(null);
  const face = useFace(props);
  const fixed = Boolean(props.readOnly) && !props.seen.disabled;
  return (
    <div ref={anchor} className="flex w-full min-w-0" onFocus={props.seen.onFocus} onBlur={props.seen.onBlur}>
      {fixed ? (
        face
      ) : (
        <PickerPopup state={props.state} title={props.title} anchor={anchor} disabled={props.seen.disabled} trigger={face}>
          {props.children}
        </PickerPopup>
      )}
    </div>
  );
}

/** A button that shows the chosen day and opens a calendar. */
function DatePickerButton({
  value,
  defaultValue = null,
  onValueChange,
  presets,
  min,
  max,
  isDateUnavailable,
  defaultMonth,
  clearable = true,
  size = 'default',
  open,
  defaultOpen,
  onOpenChange,
  labels: own,
  className,
  readOnly,
  ...props
}: DatePickerButtonProps) {
  const locale = useLocale();
  const labels = useLabels('date-picker', defaultLabels, own);
  const [current, setCurrent] = useControllableState<DateString | null>({ value, defaultValue, onChange: onValueChange });
  const state = usePicker(open, defaultOpen, onOpenChange);
  const choose = (next: DateString | null): void => {
    setCurrent(next);
    state.close();
  };
  const preset = presets?.find((entry) => entry.value === current);

  return (
    <HiddenControl
      {...props}
      value={current ?? ''}
      problem={problemWith(current, { min, max, isUnavailable: isDateUnavailable, labels, locale })}
      onReset={() => setCurrent(defaultValue)}
      target="button"
    >
      {(seen) => (
        <Face
          seen={seen}
          size={size}
          state={state}
          title={labels.title}
          readOnly={readOnly}
          className={className}
          placeholder={labels.placeholder}
          text={current ? (preset?.label ?? formatDay(current, locale)) : null}
        >
          <Calendar
            autoFocus
            aria-label={labels.title}
            className="bg-transparent"
            value={current}
            onValueChange={choose}
            min={min}
            max={max}
            isUnavailable={isDateUnavailable}
            defaultMonth={current ?? defaultMonth}
            presets={presets}
            footer={pickerFooter({
              min,
              max,
              labels,
              locale,
              onClear: clearable && current ? () => choose(null) : undefined,
            })}
          />
        </Face>
      )}
    </HiddenControl>
  );
}

/** A button that shows the chosen range, as dashboards have it. */
function DateRangePickerButton({
  value,
  defaultValue = null,
  onValueChange,
  presets,
  min,
  max,
  isDateUnavailable,
  defaultMonth,
  clearable = true,
  size = 'default',
  open,
  defaultOpen,
  onOpenChange,
  labels: own,
  className,
  readOnly,
  startName,
  endName,
  ...props
}: DateRangePickerButtonProps) {
  const locale = useLocale();
  const labels = useLabels('date-picker', defaultLabels, own);
  const [current, setCurrent] = useControllableState<DateRange | null>({ value, defaultValue, onChange: onValueChange });
  const state = usePicker(open, defaultOpen, onOpenChange);
  const one = useOneMonth(Boolean(presets?.length));
  const choose = (next: DateRange | null): void => {
    setCurrent(next);
    state.close();
  };
  const check = { min, max, isUnavailable: isDateUnavailable, labels, locale };
  const preset = presets?.find((entry) => keyOf(entry.value) === keyOf(current));

  return (
    <HiddenControl
      {...props}
      value={keyOf(current)}
      problem={current ? problemWith(current.start, check) || problemWith(current.end, check) : ''}
      onReset={() => setCurrent(defaultValue)}
      target="button"
    >
      {(seen) => (
        <>
          <Face
            seen={seen}
            size={size}
            state={state}
            title={labels.rangeTitle}
            readOnly={readOnly}
            className={className}
            placeholder={labels.rangePlaceholder}
            text={current ? (preset?.label ?? formatDayRange(current, locale)) : null}
          >
            <Calendar
              mode="range"
              autoFocus
              aria-label={labels.rangeTitle}
              className="bg-transparent"
              months={one ? 1 : 2}
              value={current}
              onValueChange={choose}
              min={min}
              max={max}
              isUnavailable={isDateUnavailable}
              defaultMonth={current?.start ?? defaultMonth}
              presets={presets}
              footer={pickerFooter({
                min,
                max,
                labels,
                locale,
                onClear: clearable && current ? () => choose(null) : undefined,
              })}
            />
          </Face>
          {startName ? <input type="hidden" name={startName} form={props.form} value={current?.start ?? ''} disabled={seen.disabled} /> : null}
          {endName ? <input type="hidden" name={endName} form={props.form} value={current?.end ?? ''} disabled={seen.disabled} /> : null}
        </>
      )}
    </HiddenControl>
  );
}

export { DatePicker, DatePickerButton, DateRangePicker, DateRangePickerButton };
