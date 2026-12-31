'use client';

/**
 * What both pickers share: the surface the calendar unfolds into (a popover, or
 * a drawer on a phone), its labels, and the sentences that say why a day is off.
 */
import { CalendarIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { formatDay, type DateString } from '../../lib/dates.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button, buttonVariants } from '../button/button.tsx';
import { CalendarRepeatContext } from '../calendar/repeat.ts';
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '../drawer/drawer.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../popover/popover.tsx';

export const defaultLabels = defineLabels({
  open: 'Open calendar',
  change: 'Change the date, {date}',
  title: 'Choose a date',
  rangeTitle: 'Choose dates',
  clear: 'Clear',
  placeholder: 'Pick a date',
  rangePlaceholder: 'Pick dates',
  start: 'Start date',
  end: 'End date',
  between: 'You can choose days from {first} to {last}.',
  from: 'You can choose {first} and later.',
  until: 'You can choose {last} and earlier.',
  tooEarly: 'Choose {first} or a later day.',
  tooLate: 'Choose {last} or an earlier day.',
  unavailable: 'That date is not available. Choose another one.',
  reversed: 'The end date is before the start date. Change one of them.',
  both: 'Choose both a start date and an end date.',
});

export type DatePickerLabels = Partial<typeof defaultLabels>;

/** Long enough to see the picked day come loose, short enough not to wait for. */
const BEAT = 140;

export interface PickerState {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Closes once the pick has been seen. From the keyboard it closes at once. */
  close: () => void;
  /** Whether the last thing done in the calendar was done with a key. */
  keyed: RefObject<boolean>;
}

export function usePicker(open?: boolean, defaultOpen = false, onOpenChange?: (open: boolean) => void): PickerState {
  const [own, setOwn] = useState(defaultOpen);
  const timer = useRef<number>(undefined);
  const keyed = useRef(false);
  const change = useRef(onOpenChange);
  useEffect(() => {
    change.current = onOpenChange;
  });
  const setOpen = useCallback((next: boolean) => {
    window.clearTimeout(timer.current);
    setOwn(next);
    change.current?.(next);
  }, []);
  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    if (keyed.current) setOpen(false);
    else timer.current = window.setTimeout(() => setOpen(false), BEAT);
  }, [setOpen]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { open: open ?? own, setOpen, close, keyed };
}

/** The new value arrives in the field: it rises into place out of a soft focus. */
export function land(box: HTMLElement | null, selector: string): void {
  // The next frame, when React has written it.
  requestAnimationFrame(() => {
    box?.querySelectorAll(selector).forEach((part, index) => {
      // The end of a range arrives after its start.
      motion(
        part,
        { opacity: [0.1, 1], translate: ['0 0.3em', '0 0'], filter: ['blur(3px)', 'blur(0px)'] },
        { spring: 'pop', delay: index * 45, fill: 'backwards' },
      );
    });
  });
}

/** Why a day cannot be used, in a sentence, or an empty string. */
export function problemWith(
  day: DateString | null,
  {
    min,
    max,
    isUnavailable,
    labels,
    locale,
  }: {
    min: DateString | undefined;
    max: DateString | undefined;
    isUnavailable: ((day: DateString) => boolean) | undefined;
    labels: typeof defaultLabels;
    locale: string;
  },
): string {
  // A year below 1000 is someone still typing.
  if (!day || day < '1000') return '';
  if (min && day < min) return fillLabel(locale, labels.tooEarly, { first: formatDay(min, locale, { dateStyle: 'long' }) });
  if (max && day > max) return fillLabel(locale, labels.tooLate, { last: formatDay(max, locale, { dateStyle: 'long' }) });
  return isUnavailable?.(day) ? labels.unavailable : '';
}

interface FooterProps {
  min: DateString | undefined;
  max: DateString | undefined;
  labels: typeof defaultLabels;
  locale: string;
  onClear: (() => void) | undefined;
}

/** Says why some days are off, and takes the choice away again. */
export function pickerFooter({ min, max, labels, locale, onClear }: FooterProps): ReactNode {
  const write = (day: DateString): string => formatDay(day, locale, { dateStyle: 'long' });
  const why =
    min && max
      ? fillLabel(locale, labels.between, { first: write(min), last: write(max) })
      : min
        ? fillLabel(locale, labels.from, { first: write(min) })
        : max
          ? fillLabel(locale, labels.until, { last: write(max) })
          : null;
  if (!why && !onClear) return null;
  return (
    // No width of its own, so a long sentence wraps under the calendar instead of widening it.
    <div data-slot="date-picker-footer" className="flex w-0 min-w-full items-center justify-end gap-3">
      {why ? <p className="min-w-0 flex-1 text-xs text-pretty text-muted-foreground">{why}</p> : null}
      {onClear ? (
        <Button variant="ghost" size="sm" onClick={onClear}>
          {labels.clear}
        </Button>
      ) : null}
    </div>
  );
}

export interface PickerPopupProps {
  state: PickerState;
  title: string;
  /** The button that opens it. Popup state and its ARIA are added to it. */
  trigger: ReactElement<Record<string, unknown>>;
  /** What the surface opens out of. */
  anchor: RefObject<HTMLElement | null>;
  disabled: boolean;
  children: ReactNode;
}

/** A popover that unfolds from the field, or a drawer where the screen is narrow. */
export function PickerPopup({ state, title, trigger, anchor, disabled, children }: PickerPopupProps) {
  const phone = useMediaQuery('(max-width: 639px)');
  const body = (
    <div
      className="contents"
      onKeyDownCapture={() => {
        state.keyed.current = true;
      }}
      onPointerDownCapture={() => {
        state.keyed.current = false;
      }}
    >
      {/* Picking what is already chosen changes nothing, and still means done. */}
      <CalendarRepeatContext value={state.close}>{children}</CalendarRepeatContext>
    </div>
  );
  // The calendar puts focus on the chosen day by itself.
  if (phone) {
    return (
      <Drawer open={state.open} onOpenChange={(open) => state.setOpen(open)}>
        <DrawerTrigger disabled={disabled} render={trigger} />
        <DrawerContent data-picker-popup="" initialFocus={false}>
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          <DrawerBody className="flex justify-center px-3">{body}</DrawerBody>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Popover open={state.open} onOpenChange={(open) => state.setOpen(open)}>
      <PopoverTrigger disabled={disabled} render={trigger} />
      <PopoverContent
        data-picker-popup=""
        aria-label={title}
        anchor={anchor}
        align="start"
        sideOffset={6}
        initialFocus={false}
        className="max-h-(--available-height) w-auto overflow-y-auto p-0"
      >
        {body}
      </PopoverContent>
    </Popover>
  );
}

/** The calendar button at the end of a typed field. */
export function calendarButton(label: string, className?: string): ReactElement<Record<string, unknown>> {
  return (
    <button
      type="button"
      data-slot="date-picker-trigger"
      aria-label={label}
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
        'relative me-1 size-7 shrink-0 self-center text-muted-foreground sn-target data-popup-open:bg-accent data-popup-open:text-foreground',
        className,
      )}
    >
      <CalendarIcon aria-hidden="true" />
    </button>
  );
}
