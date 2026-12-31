'use client';

import { useRef, useState } from 'react';
import { CircleAlertIcon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import { DatePicker } from '@snitt-ui/react/date-picker';
import { DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { dateFormat } from '@snitt-ui/react/lib/intl';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { NOW, staff, type Booking } from './data.ts';

const LENGTHS = [
  { minutes: 60, label: '1 hour' },
  { minutes: 120, label: '2 hours' },
  { minutes: 180, label: '3 hours' },
];
/** The workshop eats at noon. */
const PARTS_OF_DAY = [
  { name: 'Morning', hours: [8, 9, 10, 11] },
  { name: 'Afternoon', hours: [13, 14, 15, 16] },
];
const CLOSES = 17;

const at = (day: string, minutes: number): string =>
  `${day}T${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Whether someone already has something between these two moments. */
export const clashes = (all: Booking[], who: string, start: string, end: string, except?: string): boolean =>
  all.some((other) => other.id !== except && other.who === who && other.start < end && other.end > start);

export function useTime(): (moment: string) => string {
  const locale = useLocale();
  return (moment) => {
    const [hour = 0, minute = 0] = moment.slice(11).split(':').map(Number);
    const format = dateFormat(locale, { hour: 'numeric', minute: minute ? '2-digit' : undefined, timeZone: 'UTC' });
    return format.format(new Date(Date.UTC(2026, 0, 1, hour, minute)));
  };
}

export type Draft = Partial<Booking>;

function Pick({ label, value, onValueChange, items }: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  items: { value: string; label: string; name?: string }[];
}) {
  return (
    <FieldSet>
      <FieldLegend>{label}</FieldLegend>
      <SegmentedControl aria-label={label} value={value} onValueChange={(next) => onValueChange(next)} className="w-full">
        {items.map((item) => (
          <SegmentedControlItem key={item.value} value={item.value} className="flex-1 px-2">
            {/* An element of its own, so the words are never cut short under the sliding ink. */}
            <span>
              {item.label}
              {item.name ? <span className="sr-only"> {item.name}</span> : null}
            </span>
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </FieldSet>
  );
}

/** Books a repair, or changes one. Only times that are free can be chosen. */
export function BookingForm({ draft, all, onSave }: { draft: Draft; all: Booking[]; onSave: (booking: Omit<Booking, 'id'>) => void }) {
  const time = useTime();
  const slots = useRef<HTMLFieldSetElement>(null);
  // As the week was when the form opened, so the new booking does not take its own time while the window closes.
  const [taken] = useState(all);
  const [who, setWho] = useState(draft.who ?? staff[0].name);
  const [day, setDay] = useState(draft.start?.slice(0, 10) ?? NOW.slice(0, 10));
  const [minutes, setMinutes] = useState(() => {
    if (!draft.start || !draft.end) return 60;
    const hours = Number(draft.end.slice(11, 13)) - Number(draft.start.slice(11, 13));
    return Math.min(3, Math.max(1, hours)) * 60;
  });
  const [hour, setHour] = useState<number | null>(draft.start ? Number(draft.start.slice(11, 13)) : null);
  const [missing, setMissing] = useState(false);

  const weekend = [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
  const free = (from: number): boolean => {
    const start = at(day, from * 60);
    const end = at(day, from * 60 + minutes);
    return !weekend && start >= NOW && from * 60 + minutes <= CLOSES * 60 && !clashes(taken, who, start, end, draft.id);
  };
  // Another person or a longer job can take the chosen time away.
  const chosen = hour !== null && free(hour) ? hour : null;
  const count = PARTS_OF_DAY.flatMap((part) => part.hours).filter(free).length;
  const first = who.split(' ')[0]!;

  return (
    <Form
      className="flex min-h-0 flex-1 flex-col"
      onFormSubmit={async (values) => {
        if (chosen === null) {
          setMissing(true);
          slots.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
          return;
        }
        // Stands in for your own save.
        await new Promise((resolve) => setTimeout(resolve, 500));
        onSave({
          job: String(values.job),
          item: String(values.item),
          customer: String(values.customer),
          who,
          start: at(day, chosen * 60),
          end: at(day, chosen * 60 + minutes),
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{draft.id ? 'Change booking' : 'Book a repair'}</DialogTitle>
        <DialogDescription>Only times when the person is free can be chosen.</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="job">
              <FieldLabel>Repair</FieldLabel>
              <Input required autoComplete="off" placeholder="Zip replacement" defaultValue={draft.job} />
              <FieldError match="valueMissing">Say what needs doing.</FieldError>
            </Field>
            <Field name="item">
              <FieldLabel>Item</FieldLabel>
              <Input required autoComplete="off" placeholder="Fjäll shell jacket" defaultValue={draft.item} />
              <FieldError match="valueMissing">Name the product.</FieldError>
            </Field>
          </div>
          <Field name="customer">
            <FieldLabel>Customer</FieldLabel>
            <Input required autoComplete="off" defaultValue={draft.customer} />
            <FieldError match="valueMissing">Write whose it is.</FieldError>
          </Field>
          <Pick
            label="Who"
            value={who}
            onValueChange={setWho}
            items={staff.map(({ name }) => ({ value: name, label: name.split(' ')[0]!, name: name.split(' ')[1] }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel nativeLabel={false}>Day</FieldLabel>
              <DatePicker value={day} min={NOW.slice(0, 10)} clearable={false} onValueChange={(next) => next && setDay(next)} />
            </Field>
            <Pick
              label="Length"
              value={String(minutes)}
              onValueChange={(next) => setMinutes(Number(next))}
              items={LENGTHS.map((length) => ({ value: String(length.minutes), label: length.label }))}
            />
          </div>
          <FieldSet ref={slots}>
            <FieldLegend>Start time</FieldLegend>
            <p className="text-sm text-muted-foreground" aria-live="polite" aria-atomic="true">
              {weekend ? (
                'The workshop is closed at weekends. Pick a weekday.'
              ) : (
                <>
                  Free times for {first}: <NumberTicker value={count} />
                </>
              )}
            </p>
            {PARTS_OF_DAY.map((part) => (
              <SegmentedControl
                key={part.name}
                aria-label={part.name}
                value={chosen === null ? null : String(chosen)}
                onValueChange={(next) => {
                  setHour(Number(next));
                  setMissing(false);
                }}
                className="w-full"
              >
                {part.hours.map((from) => (
                  <SegmentedControlItem key={from} value={String(from)} disabled={!free(from)} className="flex-1 basis-0 px-1 tabular-nums disabled:line-through">
                    <span>
                      {time(at(day, from * 60))}
                      {free(from) ? null : <span className="sr-only">, not free</span>}
                    </span>
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            ))}
            {missing && chosen === null ? (
              <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive-ink">
                <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
                {count ? 'Pick a start time.' : 'Nothing is free. Try another day or person.'}
              </p>
            ) : null}
          </FieldSet>
        </FieldGroup>
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary">Cancel</Button>} />
        <FormSubmit>{draft.id ? 'Save booking' : 'Book repair'}</FormSubmit>
      </DialogFooter>
    </Form>
  );
}
