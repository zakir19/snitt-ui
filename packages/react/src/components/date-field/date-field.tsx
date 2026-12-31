'use client';

import { parseDate, parseDateTime } from '@internationalized/date';
import { useCallback } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { toCalendarDate, type DateString, type DateTimeString } from '../../lib/dates.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { SegmentedField, useWholeYear, type FieldSize } from './segments.tsx';

export type DateFieldGranularity = 'day' | 'minute';

const defaultLabels = { unavailable: 'That date is not available. Choose another one.' };

export interface DateFieldProps {
  /** A day, `2026-06-10`, or with `granularity="minute"` a day and time, `2026-06-10T14:30`. `null` is empty. */
  value?: DateString | DateTimeString | null;
  /** The starting value when you do not control it. */
  defaultValue?: DateString | DateTimeString | null;
  /** Called when every part is filled in and the year has four digits, and with `null` when one is cleared. */
  onValueChange?: (value: DateString | DateTimeString | null) => void;
  /**
   * `day` for a date, `minute` for a date and a time of day without a time zone.
   * @default 'day'
   */
  granularity?: DateFieldGranularity;
  /** The earliest value that passes, written like `value`. */
  min?: DateString | DateTimeString;
  /** The latest value that passes, written like `value`. */
  max?: DateString | DateTimeString;
  /** Return true for a day that cannot be chosen, such as a holiday. */
  isDateUnavailable?: (date: DateString) => boolean;
  /** 12 or 24 hours. Taken from the locale when left out. */
  hourCycle?: 12 | 24;
  /** Where the arrow keys start on an empty part. Today when left out. */
  placeholderDate?: DateString;
  /**
   * Height of the field. Match it to the buttons on the same row.
   * @default 'default'
   */
  size?: FieldSize;
  /** Blocks all input and leaves it out of the form. */
  disabled?: boolean;
  /** Shows the value and lets it be focused and copied, but not changed. */
  readOnly?: boolean;
  /** The form cannot be sent while it is empty. */
  required?: boolean;
  /** Marks it wrong. Inside a `Field` this happens by itself. */
  invalid?: boolean;
  /** Sends the ISO value with the surrounding form under this name. */
  name?: string;
  /** The id of a form elsewhere on the page. */
  form?: string;
  /** The id a `<label htmlFor>` points to. */
  id?: string;
  /** Focuses the first part when it appears. */
  autoFocus?: boolean;
  /** Names the field when there is no visible label. */
  'aria-label'?: string;
  /** The id of a visible label outside a `Field`. */
  'aria-labelledby'?: string;
  /** The id of a hint that is read after the name. */
  'aria-describedby'?: string;
  className?: string;
}

/** A date typed part by part, in the order your reader's language writes it. */
function DateField({
  value,
  defaultValue = null,
  onValueChange,
  granularity = 'day',
  min,
  max,
  isDateUnavailable,
  hourCycle,
  placeholderDate,
  ...props
}: DateFieldProps) {
  const labels = useLabels('date-field', defaultLabels);
  const [current, setCurrent] = useControllableState<string | null>({ value, defaultValue, onChange: onValueChange });
  const [shown, type, shortYear] = useWholeYear(current, setCurrent);
  const timed = granularity === 'minute';
  const parse = (text: string) => {
    if (!timed) return toCalendarDate(text);
    toCalendarDate(text.slice(0, 10));
    return parseDateTime(text);
  };
  // React Aria pads a year that is still being typed, as ISO does.
  const write = useCallback((next: { toString: () => string }) => next.toString().slice(0, timed ? 16 : 10), [timed]);
  const unavailable = current !== null && isDateUnavailable?.(current.slice(0, 10)) === true;

  return (
    <SegmentedField
      {...props}
      kind="date"
      slot="date-field"
      value={shown}
      setValue={type}
      resetValue={defaultValue}
      aria={{
        value: shown ? parse(shown) : null,
        granularity,
        hourCycle,
        ...(placeholderDate ? { placeholderValue: timed ? parseDateTime(placeholderDate) : parseDate(placeholderDate) } : null),
      }}
      write={write as (next: never) => string}
      nativeType={timed ? 'datetime-local' : 'date'}
      min={min}
      max={max}
      problem={shortYear || (unavailable ? labels.unavailable : '')}
    />
  );
}

export { DateField };
