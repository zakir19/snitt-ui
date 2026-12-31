'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { flushSync } from 'react-dom';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button } from '@snitt-ui/react/button';
import { Calendar } from '@snitt-ui/react/calendar';
import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { formatDay } from '@snitt-ui/react/lib/dates';
import { travel } from '@snitt-ui/react/lib/motion';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

const SERVICES = [
  { id: 'jacket', name: 'Jacket fitting', minutes: 30, price: 'Free', who: 'Noor Haddad' },
  { id: 'boots', name: 'Boot fitting', minutes: 45, price: 'Free', who: 'Aksel Berg' },
  { id: 'repair', name: 'Wool repair', minutes: 45, price: 'SEK 150', who: 'Maja Lindqvist' },
  { id: 'wax', name: 'Ski waxing', minutes: 30, price: 'SEK 220', who: 'Jonas Ek' },
];

const HOURS = [
  { name: 'Morning', times: ['10:00', '10:30', '11:00', '11:30'] },
  { name: 'Afternoon', times: ['13:00', '14:00', '15:00', '16:00'] },
];

/** A fixed today, so the example looks the same whenever you open it. */
const TODAY = '2026-06-10';
const LAST_DAY = '2026-08-08';
const MIDSUMMER = '2026-06-19';

const isClosed = (day: string): boolean => day === MIDSUMMER || new Date(`${day}T12:00:00Z`).getUTCDay() === 0;

/** Stands in for your own diary: a few times are taken, different ones each day. */
const isTaken = (service: number, day: string, time: string): boolean =>
  (Number(day.slice(-2)) * 7 + Number(time.slice(0, 2)) * 3 + Number(time.slice(3, 4)) + service) % 5 === 0;

const endOf = (time: string, minutes: number): string => {
  const total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

/** Stands in for your own request. */
const sendBooking = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

/** One line of the visit. What you chose comes loose from its control and travels here. */
function Fact({ label, value, note, land }: { label: string; value: string | undefined; note?: ReactNode; land: (node: HTMLElement | null) => void }) {
  return (
    <div className="grid min-h-9 grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-x-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>
        {value ? (
          <span key={value} ref={land} className="relative z-10 -ms-2 inline-block max-w-[calc(100%+0.5rem)] rounded-md bg-muted px-2 py-1 font-medium wrap-anywhere">
            {/* "10:00 to 10:30" would turn around on a right-to-left page. */}
            <bdi>{value}</bdi>
          </span>
        ) : (
          <span className="inline-block py-1 text-muted-foreground">Not chosen yet</span>
        )}
        {value && note ? (
          // Waits for the value to land above it.
          <span key={`note ${value}`} className="mt-1 block text-muted-foreground transition-opacity delay-200 duration-200 motion-reduce:delay-0 starting:opacity-0">
            {note}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

export default function Booking() {
  const locale = useLocale();
  const id = useId();
  const [serviceId, setService] = useState('');
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'pending' | 'success'>('idle');
  const [moved, setMoved] = useState(false);
  const [missing, setMissing] = useState('');
  const origin = useRef<DOMRect | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => prepareAnnouncer(), []);

  const serviceIndex = SERVICES.findIndex((item) => item.id === serviceId);
  const service = SERVICES[serviceIndex];
  const dayText = day ? formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long' }) : undefined;

  const changed = (): void => {
    setMissing('');
    if (status === 'success') {
      setStatus('idle');
      setMoved(true);
    }
  };

  /** A time that is taken on the new day, or for the new service, cannot stay chosen. */
  const keepTime = (nextService: number, nextDay: string | null): void => {
    if (time && nextDay && isTaken(nextService, nextDay, time)) {
      setTime('');
      announce(`${time} is taken then. Choose another time.`);
    }
  };

  /** Where a press began. A choice made with keys lands where it belongs at once. */
  const mark = (event: SyntheticEvent): void => {
    const pressed = (event.target as HTMLElement).closest('[role=radio], [role=button], button');
    const words = pressed?.querySelector('[data-slot=choice-card-title]') ?? pressed;
    if (!words) return;
    // The box of the words themselves: a title is as wide as its card.
    const range = document.createRange();
    range.selectNodeContents(words);
    origin.current = range.getBoundingClientRect();
  };

  const land = useCallback((node: HTMLElement | null): void => {
    const from = origin.current;
    if (!node || !from) return;
    origin.current = null;
    const to = node.getBoundingClientRect();
    // On a phone the summary is further down. Nothing flies to where nobody is looking.
    if (to.top > window.innerHeight || to.bottom < 0) return;
    travel(node, 'translate', [from.x + from.width / 2 - (to.x + to.width / 2), from.y + from.height / 2 - (to.y + to.height / 2)], {
      spring: 'settle',
    });
  }, []);

  /** The first of the three choices still to make, or -1. */
  const first = !service ? 0 : !day ? 1 : !time ? 2 : -1;
  const ask = (): void => setMissing(['Choose what you need first.', 'Choose a day first.', 'Choose a time first.'][first] ?? '');

  const book = async (): Promise<void> => {
    if (first >= 0) {
      ask();
      const section = sections.current[first];
      section?.querySelector<HTMLElement>('[role=radio], [role=grid] [tabindex="0"], button:not(:disabled)')?.focus();
      return;
    }
    setStatus('pending');
    await sendBooking();
    flushSync(() => setStatus('success'));
    heading.current?.focus();
    announce(`Booked. ${service!.name}, ${dayText} at ${time}.`);
  };

  const cancel = (): void => {
    flushSync(() => {
      setStatus('idle');
      setMoved(false);
      setService('');
      setDay(null);
      setTime('');
    });
    sections.current[0]?.querySelector<HTMLElement>('[role=radio]')?.focus();
    announce('Your visit is cancelled.');
  };

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 md:py-14">
        <header className="mb-8 grid gap-1">
          <p className="text-sm text-muted-foreground">Nordlund & Co</p>
          <h1 className="text-3xl font-semibold tracking-tight">Book a visit</h1>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid min-w-0 gap-10" onPointerDownCapture={mark} onKeyDownCapture={() => (origin.current = null)}>
            <section
              ref={(node) => {
                sections.current[0] = node;
              }}
              aria-labelledby={`${id}service`}
              className="grid gap-3"
            >
              <h2 id={`${id}service`} className="text-base font-semibold tracking-tight">
                What do you need?
              </h2>
              <ChoiceCardGroup
                aria-labelledby={`${id}service`}
                layout="grid"
                className="grid-cols-1 sm:grid-cols-2"
                value={serviceId}
                onValueChange={(next) => {
                  changed();
                  setService(next);
                  keepTime(
                    SERVICES.findIndex((item) => item.id === next),
                    day,
                  );
                }}
              >
                {SERVICES.map((item) => (
                  <ChoiceCard key={item.id} value={item.id}>
                    <ChoiceCardTitle>{item.name}</ChoiceCardTitle>
                    <ChoiceCardDescription>
                      {/* Starts with a number, which a right-to-left page would otherwise move to the end. */}
                      <bdi>
                        {item.minutes} minutes, {item.price === 'Free' ? 'free' : item.price}
                      </bdi>
                    </ChoiceCardDescription>
                  </ChoiceCard>
                ))}
              </ChoiceCardGroup>
            </section>

            <div className="grid items-start gap-x-8 gap-y-10 md:grid-cols-[auto_minmax(0,1fr)]">
              <section
                ref={(node) => {
                  sections.current[1] = node;
                }}
                aria-labelledby={`${id}day`}
                className="grid min-w-0 justify-items-start gap-3"
              >
                <h2 id={`${id}day`} className="text-base font-semibold tracking-tight">
                  Which day?
                </h2>
                <Calendar
                  className="max-md:w-full"
                  aria-labelledby={`${id}day`}
                  value={day}
                  min={TODAY}
                  max={LAST_DAY}
                  defaultMonth={TODAY}
                  isUnavailable={isClosed}
                  onValueChange={(next) => {
                    changed();
                    setDay(next);
                    keepTime(serviceIndex, next);
                  }}
                />
                <p className="text-sm text-muted-foreground">Closed on Sundays and Midsummer Eve.</p>
              </section>

              <section
                ref={(node) => {
                  sections.current[2] = node;
                }}
                aria-labelledby={`${id}time`}
                className="grid min-w-0 gap-3"
              >
                <h2 id={`${id}time`} className="text-base font-semibold tracking-tight">
                  What time?
                </h2>
                {day ? (
                  <div key={day} className="grid gap-4 transition-opacity duration-200 starting:opacity-0">
                    {HOURS.map((part) => (
                      <div key={part.name} className="grid gap-1.5">
                        <p className="text-sm text-muted-foreground">{part.name}</p>
                        <SegmentedControl
                          aria-label={`${part.name} times`}
                          size="lg"
                          className="w-full max-w-sm"
                          value={time || null}
                          onValueChange={(next) => {
                            changed();
                            setTime(next);
                          }}
                        >
                          {part.times.map((slot) => (
                            <SegmentedControlItem
                              key={slot}
                              value={slot}
                              disabled={isTaken(serviceIndex, day, slot)}
                              aria-label={isTaken(serviceIndex, day, slot) ? `${slot}, taken` : slot}
                              className="flex-1 px-1 text-sm tabular-nums disabled:line-through"
                            >
                              {slot}
                            </SegmentedControlItem>
                          ))}
                        </SegmentedControl>
                      </div>
                    ))}
                    <p className="text-sm text-muted-foreground">Struck times are taken.</p>
                  </div>
                ) : (
                  <p className="grid place-items-center rounded-xl bg-card px-4 py-8 text-center text-sm text-balance text-muted-foreground md:min-h-75">Choose a day to see the free times.</p>
                )}
              </section>
            </div>
          </div>

          <aside aria-labelledby={`${id}visit`} className="grid min-w-0 gap-[var(--cut,2px)] text-sm lg:sticky lg:top-6">
            <div className="grid gap-4 rounded-t-2xl rounded-b-[var(--radius-cut)] bg-card p-5">
              <div className="flex items-center gap-2">
                <h2 id={`${id}visit`} ref={heading} tabIndex={-1} className="sn-focus rounded-sm text-base font-semibold tracking-tight">
                  <TextMorph>{status === 'success' ? 'Booked' : 'Your visit'}</TextMorph>
                </h2>
                {/* The button shows the waiting. This one is there to draw the tick. */}
                {status === 'idle' ? null : <StatusIcon status={status} className={status === 'pending' ? 'opacity-0' : ''} />}
              </div>
              <dl className="grid gap-1">
                <Fact label="Service" value={service?.name} note={service ? `With ${service.who}, ${service.price === 'Free' ? 'free' : service.price}` : null} land={land} />
                <Fact label="Day" value={dayText} land={land} />
                <Fact label="Time" value={time ? `${time} to ${endOf(time, service?.minutes ?? 30)}` : undefined} land={land} />
              </dl>
            </div>

            <div className="rounded-t-[var(--radius-cut)] rounded-b-2xl bg-card p-5">
              <AutoHeight>
                {status === 'success' ? (
                  <div className="grid gap-3 transition-opacity duration-200 starting:opacity-0">
                    <p className="text-muted-foreground wrap-anywhere">
                      A confirmation is on its way to {email}. To move the visit, choose another day or time.
                    </p>
                    <Button variant="outline" onClick={cancel}>
                      Cancel visit
                    </Button>
                  </div>
                ) : (
                  <Form onFormSubmit={book}>
                    <FieldGroup className="md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:items-start">
                      <Field name="name">
                        <FieldLabel>Your name</FieldLabel>
                        <Input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
                        <FieldError match="valueMissing">Write your name, so we know who to expect.</FieldError>
                      </Field>
                      <Field name="email">
                        <FieldLabel>Email</FieldLabel>
                        <Input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
                        <FieldError match="valueMissing">Write your email address.</FieldError>
                        <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
                      </Field>
                    </FieldGroup>
                    <p role="alert" className="text-destructive-ink not-empty:mt-4">
                      {missing}
                    </p>
                    <FormSubmit size="lg" onClick={ask} loading={status === 'pending'} className="mt-5 w-full">
                      {moved ? 'Move visit' : 'Book visit'}
                    </FormSubmit>
                  </Form>
                )}
              </AutoHeight>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
