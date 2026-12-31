'use client';

import { ClockIcon } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { fromTime, toTime, type TimeString } from '../../lib/dates.ts';
import { dateFormat } from '../../lib/intl.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';
import { Listbox, ListboxItem } from '../listbox/listbox.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../popover/popover.tsx';
import { SegmentedField, type FieldSize } from '../date-field/segments.tsx';

const defaultLabels = {
  choose: 'Choose a time',
  times: 'Times',
  unavailable: 'That time is not available. Choose another one.',
};

const minutesOf = (time: TimeString): number => {
  const { hour, minute } = toTime(time);
  return hour * 60 + minute;
};

const timeOf = (minutes: number): TimeString =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export interface TimeFieldProps {
  /** A time of day as `14:30`, whatever the clock shows. `null` is empty. */
  value?: TimeString | null;
  /** The starting value when you do not control it. */
  defaultValue?: TimeString | null;
  /** Called when every part is filled in, and with `null` when one is cleared. */
  onValueChange?: (value: TimeString | null) => void;
  /**
   * Minutes between the times that are allowed, counted from `min`. The arrow
   * keys on the minutes go by it, and `TimePicker` lists them.
   */
  step?: number;
  /** The earliest time that passes. Not later than `max`: a range cannot run over midnight. */
  min?: TimeString;
  /** The latest time that passes. Not earlier than `min`, or `TimePicker` has no times to list. */
  max?: TimeString;
  /** Return true for a time that cannot be chosen, such as a booked one. */
  isTimeUnavailable?: (time: TimeString) => boolean;
  /** 12 or 24 hours. Taken from the locale when left out. */
  hourCycle?: 12 | 24;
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
  /** Sends the value with the surrounding form under this name. */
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

interface BaseProps extends Omit<TimeFieldProps, 'value' | 'defaultValue' | 'onValueChange'> {
  value: TimeString | null;
  setValue: (value: TimeString | null) => void;
  resetValue: TimeString | null;
  slot: string;
  boxRef?: React.Ref<HTMLDivElement>;
  end?: ReactNode | ((disabled: boolean) => ReactNode);
  popupSelector?: string;
}

function Base({ value, setValue, step, min, max, isTimeUnavailable, hourCycle, ...props }: BaseProps) {
  const labels = useLabels('time-field', defaultLabels);
  const unavailable = value !== null && isTimeUnavailable?.(value) === true;

  // React Aria steps the minutes by one. With a step the arrows go straight to
  // the next time that is allowed.
  const stepMinutes = (event: KeyboardEvent<HTMLDivElement>): void => {
    const direction = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
    const part = (event.target as HTMLElement).dataset.type;
    if (!direction || !step || step <= 1 || part !== 'minute' || value === null || props.readOnly) return;
    event.preventDefault();
    event.stopPropagation();
    const base = min ? minutesOf(min) : 0;
    const steps = (minutesOf(value) - base) / step;
    const next = base + (direction > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1) * step;
    setValue(timeOf(((next % 1440) + 1440) % 1440));
  };

  return (
    <SegmentedField
      {...props}
      kind="time"
      value={value}
      setValue={setValue}
      aria={{ value: value ? toTime(value) : null, granularity: 'minute', hourCycle }}
      write={fromTime as (next: never) => string}
      nativeType="time"
      min={min}
      max={max}
      nativeStep={step ? step * 60 : undefined}
      problem={unavailable ? labels.unavailable : ''}
      onKeyDownCapture={stepMinutes}
    />
  );
}

/** A time of day typed part by part, on a 12 or 24 hour clock as the reader is used to. */
function TimeField({ value, defaultValue = null, onValueChange, ...props }: TimeFieldProps) {
  const [current, setCurrent] = useControllableState<TimeString | null>({ value, defaultValue, onChange: onValueChange });
  return <Base {...props} slot="time-field" value={current} setValue={setCurrent} resetValue={defaultValue} />;
}

export interface TimePickerProps extends TimeFieldProps {
  /** Whether the list is showing. */
  open?: boolean;
  /**
   * Whether the list starts open when you do not control it.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Your translations of the button, the list name and the unavailable message. */
  labels?: Partial<typeof defaultLabels>;
}

/** A time field with a list of times that unfolds from it, for booking. */
function TimePicker({
  value,
  defaultValue = null,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  labels: ownLabels,
  className,
  ...props
}: TimePickerProps) {
  const labels = useLabels('time-field', defaultLabels, ownLabels);
  const locale = useLocale();
  const [current, setCurrent] = useControllableState<TimeString | null>({ value, defaultValue, onChange: onValueChange });
  const [shown, setShown] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const list = useRef<HTMLDivElement>(null);

  const step = props.step ?? 30;
  const first = props.min ? minutesOf(props.min) : 0;
  const last = props.max ? minutesOf(props.max) : 1439;
  const times = shown
    ? Array.from({ length: Math.max(0, Math.floor((last - first) / step) + 1) }, (_, index) => timeOf(first + index * step))
    : [];
  const format = dateFormat(locale, { hour: 'numeric', minute: '2-digit', hourCycle: props.hourCycle && `h${props.hourCycle === 12 ? 12 : 23}`, timeZone: 'UTC' });
  const written = (time: TimeString): string => format.format(new Date(Date.UTC(2000, 0, 1, 0, minutesOf(time))));

  // The list opens at the chosen time, or the one nearest to it.
  const at = current === null ? 0 : Math.max(0, times.findLastIndex((time) => time <= current));

  return (
    <Popover open={shown} onOpenChange={(next) => setShown(next)}>
      <Base
        {...props}
        slot="time-picker"
        className={className}
        value={current}
        setValue={setCurrent}
        resetValue={defaultValue}
        boxRef={setBox}
        popupSelector="[data-slot='time-picker-content']"
        end={(disabled) => (
          <PopoverTrigger
            data-slot="time-picker-trigger"
            aria-label={labels.choose}
            disabled={disabled || props.readOnly}
            className="sn-press sn-focus-inset sn-target relative me-0.5 my-0.5 flex aspect-square shrink-0 cursor-pointer items-center justify-center rounded-[calc(var(--radius)-3px)] text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50 data-popup-open:bg-accent data-popup-open:text-accent-foreground"
          >
            <ClockIcon aria-hidden="true" className="size-4" />
          </PopoverTrigger>
        )}
      />
      <PopoverContent
        anchor={box}
        align="start"
        sideOffset={6}
        aria-label={labels.choose}
        data-slot="time-picker-content"
        className="w-(--anchor-width) min-w-40 p-0"
        initialFocus={() => list.current?.querySelectorAll<HTMLElement>('[role="option"]')[at] ?? list.current}
      >
        <Listbox<TimeString>
          ref={list}
          aria-label={labels.times}
          value={current}
          onValueChange={(next) => {
            setCurrent(next);
            setShown(false);
          }}
          className="relative isolate max-h-[min(16rem,var(--available-height))] rounded-none border-0 bg-transparent"
        >
          {times.map((time) => {
            const taken = props.isTimeUnavailable?.(time) === true;
            return (
              <ListboxItem
                key={time}
                value={time}
                disabled={taken}
                // Choosing the time that is already chosen changes nothing, and still means done.
                onClick={() => {
                  if (time === current) setShown(false);
                }}
                className={cn('not-data-selected:not-data-disabled:hover:bg-transparent', taken && 'line-through')}
              >
                {written(time)}
              </ListboxItem>
            );
          })}
          <Glider match="[data-highlighted]" pace="quick" className="rounded-md bg-accent" />
        </Listbox>
      </PopoverContent>
    </Popover>
  );
}

export { TimeField, TimePicker };
