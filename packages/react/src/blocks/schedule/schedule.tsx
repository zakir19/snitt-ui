'use client';

import { useRef, useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { Calendar } from '@snitt-ui/react/calendar';
import { Checkbox, CheckboxGroup } from '@snitt-ui/react/checkbox';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@snitt-ui/react/dialog';
import { EventCalendar, type CalendarEvent } from '@snitt-ui/react/event-calendar';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { addDays, formatDay, startOfWeek } from '@snitt-ui/react/lib/dates';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { BookingForm, clashes, useTime, type Draft } from './booking-form.tsx';
import { NOW, bookings, staff, type Booking } from './data.ts';

const dots: Record<number, string> = { 1: 'bg-chart-1', 2: 'bg-chart-2', 3: 'bg-chart-3', 4: 'bg-chart-4' };

export default function Schedule() {
  const locale = useLocale();
  const time = useTime();
  const [all, setAll] = useState(bookings);
  const [shown, setShown] = useState<string[]>(() => staff.map((person) => person.name));
  const [date, setDate] = useState(NOW.slice(0, 10));
  const [form, setForm] = useState<{ open: boolean; draft: Draft; key: number }>({ open: false, draft: {}, key: 0 });
  const [details, setDetails] = useState<{ open: boolean; id: string }>({ open: false, id: '' });
  // The small calendar keeps its own month, until the large one leaves it behind.
  const small = useRef(date.slice(0, 7));
  const [smallKey, setSmallKey] = useState(0);
  const last = useRef(bookings.length);

  const show = (day: string): void => {
    setDate(day);
    if (day.slice(0, 7) !== small.current) {
      small.current = day.slice(0, 7);
      setSmallKey((key) => key + 1);
    }
  };

  const events: CalendarEvent[] = all
    .filter((booking) => shown.includes(booking.who))
    .map((booking) => ({
      id: booking.id,
      // Who it is with is in words as well as in the colour.
      title: `${booking.job}, ${booking.who.split(' ')[0]}`,
      start: booking.start,
      end: booking.end,
      tone: staff.find((person) => person.name === booking.who)?.tone,
    }));

  const from = startOfWeek(date, locale);
  const to = addDays(from, 7);
  const thisWeek = all.filter((booking) => booking.start >= from && booking.start < to);

  const book = (draft: Draft): void => setForm((now) => ({ open: true, draft, key: now.key + 1 }));

  const save = (fields: Omit<Booking, 'id'>): void => {
    const id = form.draft.id ?? `b${(last.current += 1)}`;
    const next = { id, ...fields };
    setAll((now) => (form.draft.id ? now.map((booking) => (booking.id === id ? next : booking)) : [...now, next]));
    // Show what was just booked, whoever was ticked and whatever week was open.
    setShown((now) => (now.includes(next.who) ? now : [...now, next.who]));
    show(next.start.slice(0, 10));
    setForm((now) => ({ ...now, open: false }));
    toast.success(form.draft.id ? 'Booking changed' : 'Repair booked', {
      description: `${next.who} at ${time(next.start)}, ${formatDay(next.start.slice(0, 10), locale, { weekday: 'long', day: 'numeric', month: 'long' })}.`,
    });
  };

  const moved = (_: CalendarEvent[], event: CalendarEvent): void => {
    const booking = all.find((item) => item.id === event.id)!;
    const next = { ...booking, start: event.start, end: event.end };
    setAll((now) => now.map((item) => (item.id === next.id ? next : item)));
    const undo = { label: 'Undo', onClick: () => setAll((now) => now.map((item) => (item.id === booking.id ? booking : item))) };
    if (clashes(all, next.who, next.start, next.end, next.id)) {
      toast.warning(`${next.who} is double booked`, { description: `${next.job} now overlaps another repair.`, action: undo });
    } else toast.success('Booking moved', { description: `${next.job} with ${next.who}.`, action: undo });
  };

  const selected = all.find((booking) => booking.id === details.id);

  const cancel = (booking: Booking): void => {
    setDetails((now) => ({ ...now, open: false }));
    setAll((now) => now.filter((item) => item.id !== booking.id));
    toast('Booking cancelled', {
      description: `${booking.job} for ${booking.customer}.`,
      action: { label: 'Undo', onClick: () => setAll((now) => [...now, booking]) },
    });
  };

  return (
    <main className="min-h-dvh bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-balance">Workshop bookings</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Nordlund & Co. Booked this week: <NumberTicker value={thisWeek.length} />
            </p>
          </div>
          <Dialog
            open={form.open}
            onOpenChange={(open) => (open ? book({ start: `${date < NOW.slice(0, 10) ? NOW.slice(0, 10) : date}` }) : setForm((now) => ({ ...now, open })))}
          >
            <DialogTrigger
              render={
                <Button>
                  <ButtonIcon>
                    <PlusIcon aria-hidden="true" />
                  </ButtonIcon>
                  Book a repair
                </Button>
              }
            />
            <DialogContent>
              <BookingForm key={form.key} draft={form.draft} all={all} onSave={save} />
            </DialogContent>
          </Dialog>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
          <aside aria-label="Dates and staff" className="flex min-w-0 flex-col gap-6 lg:w-68">
            {/* On a phone the arrows above the bookings are enough. */}
            <div className="max-lg:hidden">
              <Calendar
                key={smallKey}
                aria-label="Show another day"
                value={date}
                defaultMonth={date}
                renderDay={(day) =>
                  events.some((event) => event.start.startsWith(day)) ? <span className="block size-1 rounded-full border border-transparent bg-current" /> : null
                }
                describeDay={(day) => {
                  const count = events.filter((event) => event.start.startsWith(day)).length;
                  return count ? `${count} ${count === 1 ? 'booking' : 'bookings'}` : '';
                }}
                onValueChange={(day) => day && show(day)}
                onMonthChange={(month) => {
                  small.current = month.slice(0, 7);
                }}
              />
            </div>
            <section aria-labelledby="staff-title">
              <h2 id="staff-title" className="mb-2 text-sm font-semibold max-lg:sr-only">
                Staff
              </h2>
              <CheckboxGroup aria-labelledby="staff-title" value={shown} onValueChange={setShown} className="max-lg:flex max-lg:flex-row max-lg:flex-wrap max-lg:gap-x-5 max-lg:gap-y-2 lg:gap-0">
                {staff.map((person) => (
                  <Field key={person.name} orientation="inline" className="w-auto lg:min-h-9 lg:items-center">
                    <Checkbox value={person.name} />
                    <FieldLabel className="flex flex-1 items-center gap-2 font-normal">
                      <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${dots[person.tone]} forced-colors:hidden`} />
                      <span className="flex-1">{person.name}</span>
                      <span className="text-muted-foreground tabular-nums max-lg:sr-only">
                        <NumberTicker value={thisWeek.filter((booking) => booking.who === person.name).length} />
                        <span className="sr-only"> this week</span>
                      </span>
                    </FieldLabel>
                  </Field>
                ))}
              </CheckboxGroup>
            </section>
          </aside>

          <section aria-label="Bookings" className="min-w-0">
            <EventCalendar
              // Repairs are booked by the hour, so the row for whole days has nothing to hold.
              className="[&_[data-slot=event-calendar-all-day]]:hidden"
              events={events}
              onEventsChange={moved}
              onEventSelect={(event) => setDetails({ open: true, id: event.id })}
              onEventCreate={({ start, end }) => book(start.includes('T') ? { start, end } : { start })}
              date={date}
              onDateChange={show}
              now={NOW}
              defaultView="week"
              views={['week', 'day', 'agenda']}
              dayStart="08:00"
              dayEnd="17:00"
              workingHours={{ start: '08:00', end: '17:00' }}
              labels={{ calendar: 'Repair bookings', nothing: 'Nothing booked' }}
            />
          </section>
        </div>
      </div>

      <Dialog open={details.open} onOpenChange={(open) => setDetails((now) => ({ ...now, open }))}>
        <DialogContent size="sm">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>{selected.job}</DialogTitle>
              </DialogHeader>
              <DialogBody>
                <DescriptionList>
                  <DescriptionTerm>Item</DescriptionTerm>
                  <DescriptionDetails>{selected.item}</DescriptionDetails>
                  <DescriptionTerm>Customer</DescriptionTerm>
                  <DescriptionDetails>{selected.customer}</DescriptionDetails>
                  <DescriptionTerm>With</DescriptionTerm>
                  <DescriptionDetails>{selected.who}</DescriptionDetails>
                  <DescriptionTerm>When</DescriptionTerm>
                  <DescriptionDetails>
                    {formatDay(selected.start.slice(0, 10), locale, { weekday: 'long', day: 'numeric', month: 'long' })}
                  </DescriptionDetails>
                  <DescriptionDetails>
                    {time(selected.start)} to {time(selected.end)}
                  </DescriptionDetails>
                </DescriptionList>
              </DialogBody>
              <DialogFooter>
                {selected.end <= NOW ? (
                  // What has happened stays as it was.
                  <DialogClose render={<Button variant="secondary">Close</Button>} />
                ) : (
                  <>
                  <Button variant="secondary" onClick={() => cancel(selected)}>
                    Cancel booking
                  </Button>
                  <Button
                    onClick={() => {
                      setDetails((now) => ({ ...now, open: false }));
                      book(selected);
                    }}
                  >
                    Change booking
                  </Button>
                  </>
                )}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      <Toaster />
    </main>
  );
}
