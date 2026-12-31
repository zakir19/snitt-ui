'use client';

import { useState } from 'react';
import { CheckIcon, MinusIcon } from 'lucide-react';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Glider } from '@snitt-ui/react/glider';
import { Input } from '@snitt-ui/react/input';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { RadioGroup, RadioGroupItem } from '@snitt-ui/react/radio-group';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';

type Billing = 'month' | 'year';

/** Yearly costs ten months, so two are free. */
const PLANS = [
  { id: 'drop-in', name: 'Drop-in', month: 0, year: 0 },
  { id: 'season', name: 'Season', month: 59, year: 590 },
  { id: 'household', name: 'Household', month: 119, year: 1190 },
] as const;

type PlanId = (typeof PLANS)[number]['id'];

/** One value for each plan, in the order above. `true` and `false` mean included or not. */
type Values = [string | boolean, string | boolean, string | boolean];

const GROUPS: { title: string; rows: { name: string; note?: string; values: Values }[] }[] = [
  {
    title: 'Repairs',
    rows: [
      { name: 'Small repairs', note: 'Seams, buttons and small patches', values: ['List price', '3 a year', '8 a year'] },
      { name: 'Zips and large patches', values: ['List price', '15% off', '25% off'] },
      { name: 'Time in the workshop', note: 'Working days', values: ['10 days', '7 days', '5 days'] },
    ],
  },
  {
    title: 'Care',
    rows: [
      { name: 'Wash and reproof', note: 'Shell jackets and trousers', values: ['240 kr', '1 a year', '4 a year'] },
      { name: 'Check before winter', values: [false, true, true] },
    ],
  },
  {
    title: 'Getting it to us',
    rows: [
      { name: 'Post, each way', values: ['79 kr', 'Free', 'Free'] },
      { name: 'Loan jacket while you wait', values: [false, false, true] },
      { name: 'People covered', values: ['1', '1', 'Up to 5'] },
    ],
  },
];

const COLUMNS = 'grid-cols-[31%_23%_23%_23%] @max-[40rem]:grid-cols-3';
/** On a phone each row is its own little grid: the name on top, the three values under it. */
const ROW = '@max-[40rem]:grid @max-[40rem]:grid-cols-3';
const NAME = '@max-[40rem]:col-span-3 @max-[40rem]:pb-0!';

function Value({ value }: { value: string | boolean }) {
  if (typeof value === 'string') return value;
  const Icon = value ? CheckIcon : MinusIcon;
  return (
    <>
      <Icon aria-hidden="true" className="inline size-4 align-middle" />
      <span className="sr-only">{value ? 'Included' : 'Not included'}</span>
    </>
  );
}

export default function Pricing() {
  const [billing, setBilling] = useState<Billing>('month');
  const [chosen, setChosen] = useState<PlanId>('season');
  const [joined, setJoined] = useState<{ plan: PlanId; email: string } | null>(null);
  const [open, setOpen] = useState(false);

  const plan = PLANS.find((item) => item.id === chosen) ?? PLANS[1];
  const price = plan[billing];
  const per = billing === 'month' ? 'a month' : 'a year';
  const saved = plan.month * 12 - plan.year;
  const current = joined?.plan === chosen;
  const free = price === 0;

  const join = async (values: Record<string, unknown>): Promise<void> => {
    // Stands in for your own payment step.
    await new Promise((resolve) => setTimeout(resolve, 900));
    setJoined({ plan: chosen, email: String(values.email) });
    setOpen(false);
  };

  return (
    <main className="min-h-dvh bg-background px-4 py-10 text-foreground sm:px-8 sm:py-16">
      <div className="mx-auto grid w-full max-w-4xl gap-8">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div className="grid max-w-md gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Repair plans for the gear you keep</h1>
            <p className="text-pretty text-muted-foreground">
              Nordlund & Co mends it in Östersund. Pick how often you expect to send something in.
            </p>
          </div>
          <div className="grid justify-items-start gap-2">
            <SegmentedControl aria-label="Billing" value={billing} onValueChange={(value) => setBilling(value as Billing)}>
              <SegmentedControlItem value="month">Monthly</SegmentedControlItem>
              <SegmentedControlItem value="year">Yearly</SegmentedControlItem>
            </SegmentedControl>
            <p className="text-sm text-muted-foreground">A year costs the same as ten months.</p>
          </div>
        </header>

        <RadioGroup aria-label="Plan" value={chosen} onValueChange={setChosen} className="@container block">
          <div className="relative">
            {/* The chosen plan's column: a piece behind the table that slides to it. */}
            <div aria-hidden="true" className={`absolute inset-0 isolate grid ${COLUMNS}`}>
              <span className="@max-[40rem]:hidden" />
              {PLANS.map((item) => (
                <span key={item.id} data-active={item.id === chosen || undefined} />
              ))}
              <Glider match="[data-active]" className="bg-card forced-colors:border forced-colors:border-[Highlight]" />
            </div>
            <Table
              aria-label="What each plan includes"
              containerClassName="relative overflow-visible"
              className="table-fixed [--table-backdrop:transparent] @max-[40rem]:block [&_tbody>tr:hover>*]:bg-transparent! @max-[40rem]:[&_tbody>tr>*]:bg-none!"
            >
              <TableHeader className="@max-[40rem]:block">
                <TableRow className={ROW}>
                  <TableHead className="w-[31%] bg-transparent @max-[40rem]:sr-only">
                    <span className="sr-only">What you get</span>
                  </TableHead>
                  {PLANS.map((item) => (
                    <TableHead key={item.id} className="w-[23%] bg-transparent p-0! align-top whitespace-normal! @max-[40rem]:w-auto">
                      <label className="grid cursor-pointer content-start justify-items-start gap-2 p-3 pt-4 text-start sm:p-4">
                        <span className="flex items-center gap-2 text-base font-semibold text-foreground @max-[30rem]:flex-col @max-[30rem]:items-start">
                          <RadioGroupItem value={item.id} />
                          {item.name}
                        </span>
                        <span className="flex flex-wrap items-baseline gap-x-1 text-foreground">
                          <NumberTicker value={item[billing]} className="text-2xl font-semibold tracking-tight sm:text-3xl" />
                          <span className="text-sm font-medium">kr</span>
                        </span>
                        {/* One line for both, so joining a plan does not push the rows down. */}
                        <span className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal">
                          {item.month === 0 ? 'pay per repair' : per}
                          {joined?.plan === item.id ? <Badge color="success">Your plan</Badge> : null}
                        </span>
                      </label>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              {GROUPS.map((group) => (
                <TableBody key={group.title} className="@max-[40rem]:block">
                  <TableRow className={ROW}>
                    <TableHead scope="rowgroup" colSpan={4} className="pt-5! pb-2! text-base font-semibold @max-[40rem]:col-span-3">
                      {group.title}
                    </TableHead>
                  </TableRow>
                  {group.rows.map((row) => (
                    <TableRow key={row.name} className={`${ROW} @max-[40rem]:border-b @max-[40rem]:border-border`}>
                      <TableHead scope="row" className={`font-medium ${NAME}`}>
                        {row.name}
                        {row.note ? <span className="block text-xs font-normal text-muted-foreground">{row.note}</span> : null}
                      </TableHead>
                      {row.values.map((value, index) => (
                        <TableCell
                          key={PLANS[index]?.id}
                          data-chosen={PLANS[index]?.id === chosen || undefined}
                          className="text-muted-foreground transition-colors data-chosen:font-medium data-chosen:text-foreground sm:px-4!"
                        >
                          <Value value={value} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              ))}
            </Table>
          </div>
        </RadioGroup>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-card p-5 text-card-foreground sm:px-7">
          <div className="grid gap-1" role="status">
            <p className="text-lg font-semibold">
              {plan.name}
              {free ? ', nothing to pay until you send something in' : null}
              {free ? null : (
                <>
                  , <NumberTicker value={price} /> kr {per}
                </>
              )}
            </p>
            <p className="text-sm text-muted-foreground">
              {current
                ? `This is your plan. We sent the details to ${joined?.email}.`
                : free
                  ? 'You pay the list price for each repair.'
                  : billing === 'year'
                    ? `Paid once a year. You save ${saved} kr.`
                    : 'Stop any month from your account.'}
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
              render={
                <Button size="lg" disabled={current} focusableWhenDisabled className="max-sm:w-full">
                  {current ? `You are on ${plan.name}` : free ? 'Create free account' : `Choose ${plan.name}`}
                </Button>
              }
            />
            <DialogContent size="sm">
              <Form onFormSubmit={join} className="flex min-h-0 flex-col">
                <DialogHeader>
                  <DialogTitle>{free ? 'Create a free account' : `Start ${plan.name}`}</DialogTitle>
                  <DialogDescription>
                    {free ? 'You pay only when we repair something.' : `${price} kr ${per}. The first payment is taken today.`}
                  </DialogDescription>
                </DialogHeader>
                <DialogBody>
                  <FieldGroup>
                    <Field name="name">
                      <FieldLabel>Name</FieldLabel>
                      <Input required autoComplete="name" />
                      <FieldError match="valueMissing">Write your name, so we can label your gear.</FieldError>
                    </Field>
                    <Field name="email">
                      <FieldLabel>Email</FieldLabel>
                      <Input type="email" required autoComplete="email" />
                      <FieldError match="valueMissing">Write the address for your receipts.</FieldError>
                      <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
                    </Field>
                  </FieldGroup>
                </DialogBody>
                <DialogFooter>
                  <DialogClose render={<Button variant="secondary">Cancel</Button>} />
                  <FormSubmit>{free ? 'Create account' : `Start ${plan.name}`}</FormSubmit>
                </DialogFooter>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </main>
  );
}
