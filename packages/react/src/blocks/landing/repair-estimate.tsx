'use client';

import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';

/** The price list. The estimate and the table further down read the same one. */
export const GARMENTS = [
  {
    id: 'jacket',
    name: 'Jacket',
    jobs: [
      { id: 'zip', name: 'Replace the main zip', price: 390, days: 7 },
      { id: 'tear', name: 'Patch a tear', price: 180, days: 6 },
      { id: 'seam', name: 'Tape a leaking seam', price: 140, days: 4 },
      { id: 'proof', name: 'Wash and reproof', price: 240, days: 3 },
    ],
  },
  {
    id: 'trousers',
    name: 'Trousers',
    jobs: [
      { id: 'fly', name: 'Replace the fly zip', price: 220, days: 6 },
      { id: 'knee', name: 'Patch a knee or seat', price: 190, days: 6 },
      { id: 'seam', name: 'Sew up a seam', price: 120, days: 4 },
      { id: 'proof', name: 'Wash and reproof', price: 180, days: 3 },
    ],
  },
  {
    id: 'down',
    name: 'Down',
    jobs: [
      { id: 'zip', name: 'Replace the zip', price: 420, days: 8 },
      { id: 'baffle', name: 'Patch a baffle', price: 160, days: 5 },
      { id: 'fill', name: 'Top up the down', price: 350, days: 9 },
      { id: 'wash', name: 'Wash and dry', price: 260, days: 4 },
    ],
  },
  {
    id: 'pack',
    name: 'Pack',
    jobs: [
      { id: 'buckle', name: 'Fit a new buckle', price: 90, days: 3 },
      { id: 'zip', name: 'Replace a zip', price: 280, days: 7 },
      { id: 'strap', name: 'Restitch a strap', price: 160, days: 4 },
      { id: 'clean', name: 'Clean it', price: 150, days: 3 },
    ],
  },
] as const;

type Garment = (typeof GARMENTS)[number];

export function RepairEstimate() {
  const [garment, setGarment] = useState<Garment['id']>('jacket');
  const [picked, setPicked] = useState<Record<string, string[]>>({ jacket: ['tear'] });
  const [open, setOpen] = useState(false);
  const [booked, setBooked] = useState<{ tag: string; email: string } | null>(null);
  const [count, setCount] = useState(2418);
  const lines = useListMotion<HTMLUListElement>();

  const current = GARMENTS.find((item) => item.id === garment) ?? GARMENTS[0];
  const chosen = picked[garment] ?? [];
  const jobs = current.jobs.filter((job) => chosen.includes(job.id));
  const total = jobs.reduce((sum, job) => sum + job.price, 0);
  const days = Math.max(0, ...jobs.map((job) => job.days));

  const book = async (values: Record<string, unknown>): Promise<void> => {
    // Stands in for your own booking service.
    await new Promise((resolve) => setTimeout(resolve, 900));
    setBooked({ tag: `R-${count}`, email: String(values.email) });
  };

  const change = (next: boolean): void => {
    setOpen(next);
    if (next && booked) {
      setBooked(null);
      setCount(count + 1);
    }
  };

  return (
    <section aria-labelledby="estimate-title" className="grid min-w-0 gap-0.5">
      <div className="grid gap-4 rounded-t-3xl rounded-b-cut bg-card p-4 text-card-foreground sm:p-6">
        <h2 id="estimate-title" className="text-lg font-semibold tracking-tight">
          What needs mending?
        </h2>
        <SegmentedControl
          aria-label="Garment"
          value={garment}
          onValueChange={(value) => setGarment(value as Garment['id'])}
          className="w-full"
          size="sm"
        >
          {GARMENTS.map((item) => (
            <SegmentedControlItem key={item.id} value={item.id} className="px-0.5 max-[22rem]:text-xs">
              {item.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        {/* Keyed, so each garment starts with its own cards and nothing morphs from another's. */}
        <ChoiceCardGroup
          key={garment}
          multiple
          layout="grid"
          className="grid-cols-1! sm:grid-cols-2!"
          aria-label="Damage"
          value={chosen}
          onValueChange={(value) => setPicked({ ...picked, [garment]: value })}
        >
          {current.jobs.map((job) => (
            <ChoiceCard key={job.id} value={job.id} className="p-3 sm:p-4">
              <ChoiceCardTitle>{job.name}</ChoiceCardTitle>
              <ChoiceCardDescription>{job.price} kr</ChoiceCardDescription>
            </ChoiceCard>
          ))}
        </ChoiceCardGroup>
      </div>

      <div className="rounded-t-cut rounded-b-3xl bg-card p-4 text-card-foreground sm:p-6">
        <AutoHeight>
          {/* The lines of the job ticket. They drop in and leave as you tick. */}
          <ul ref={lines} aria-label="Your estimate" className="relative grid gap-1.5 text-sm">
            {jobs.map((job) => (
              <li key={job.id} className="flex items-baseline justify-between gap-4">
                <span>{job.name}</span>
                <span className="shrink-0 tabular-nums">{job.price} kr</span>
              </li>
            ))}
          </ul>
          {jobs.length === 0 ? <p className="text-sm text-muted-foreground">Tick what is wrong and the price shows here.</p> : null}
        </AutoHeight>
        <div className="sn-slice -mx-4 my-4 sm:-mx-6" />
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div role="status" className="grid gap-0.5">
            <p className="flex items-baseline gap-1.5">
              <NumberTicker value={total} className="text-4xl font-semibold tracking-tight" />
              <span className="font-medium">kr</span>
            </p>
            <p className="text-sm text-muted-foreground">
              {days === 0 ? (
                'Nothing to mend yet'
              ) : (
                <>
                  Back in about <NumberTicker value={days} /> working days
                </>
              )}
            </p>
          </div>
          <Dialog open={open} onOpenChange={change}>
            <DialogTrigger
              render={
                <Button size="lg" disabled={jobs.length === 0} focusableWhenDisabled className="max-sm:w-full">
                  Book this repair
                </Button>
              }
            />
            <DialogContent size="sm">
              {booked ? (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <StatusIcon status="success" className="size-5" />
                      Booked as {booked.tag}
                    </DialogTitle>
                    <DialogDescription>
                      We sent the details to {booked.email}. Nothing is paid until you have approved the price.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose render={<Button autoFocus>Done</Button>} />
                  </DialogFooter>
                </>
              ) : (
                <Form onFormSubmit={book} className="flex min-h-0 flex-col">
                  <DialogHeader>
                    <DialogTitle>Book this repair</DialogTitle>
                    <DialogDescription>
                      {current.name}, {total} kr. We look at it first and confirm the price.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogBody>
                    <FieldGroup>
                      <Field name="name">
                        <FieldLabel>Name</FieldLabel>
                        <Input required autoComplete="name" />
                        <FieldError match="valueMissing">Write your name, so we can put it on the tag.</FieldError>
                      </Field>
                      <Field name="email">
                        <FieldLabel>Email</FieldLabel>
                        <Input type="email" required autoComplete="email" />
                        <FieldError match="valueMissing">Write the address we should answer to.</FieldError>
                        <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
                      </Field>
                      <div className="grid gap-2">
                        <span id="handover" className="text-sm font-medium">
                          How it gets to us
                        </span>
                        <SegmentedControl name="handover" defaultValue="shop" aria-labelledby="handover" className="w-full">
                          <SegmentedControlItem value="shop">Drop it off</SegmentedControlItem>
                          <SegmentedControlItem value="post">Post it</SegmentedControlItem>
                        </SegmentedControl>
                      </div>
                    </FieldGroup>
                  </DialogBody>
                  <DialogFooter>
                    <DialogClose render={<Button variant="secondary">Cancel</Button>} />
                    <FormSubmit>Send booking</FormSubmit>
                  </DialogFooter>
                </Form>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </section>
  );
}
