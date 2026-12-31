'use client';

import { useEffect, useRef, useState } from 'react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@snitt-ui/react/combobox';
import { DatePicker } from '@snitt-ui/react/date-picker';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { addDays, formatDay } from '@snitt-ui/react/lib/dates';
import { numberFormat } from '@snitt-ui/react/lib/intl';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { Textarea } from '@snitt-ui/react/textarea';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { CUSTOMERS, FIRST_LINES, totalsOf, type Customer, type Line } from './data.ts';
import { Lines } from './lines.tsx';
import { Paper } from './paper.tsx';

const SEK = { style: 'currency', currency: 'SEK' } as const;
const NUMBER = 'NL-2048';
const card = 'rounded-2xl bg-card p-4 text-card-foreground sm:p-6';

export default function InvoiceEditor() {
  const locale = useLocale();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [issued, setIssued] = useState('2026-06-10');
  const [terms, setTerms] = useState('30');
  const [lines, setLines] = useState<Line[]>(FIRST_LINES);
  const [note, setNote] = useState('Thank you. Please write the invoice number with your payment.');
  const [state, setState] = useState<'draft' | 'sending' | 'sent'>('draft');
  const [problem, setProblem] = useState('');
  const [saved, setSaved] = useState('');
  const timer = useRef(0);
  const again = useRef<HTMLButtonElement>(null);
  const rates = useListMotion<HTMLDListElement>();

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (state === 'sent') again.current?.focus();
  }, [state]);

  const money = (value: number): string => numberFormat(locale, SEK).format(value);
  const totals = totalsOf(lines);
  const due = addDays(issued, Number(terms));
  const day = (value: string): string => formatDay(value, locale, { dateStyle: 'long' });
  const draft = JSON.stringify([customer?.value, issued, terms, lines, note]);
  const locked = state !== 'draft';

  const send = (): void => {
    if (!lines.length) {
      setProblem('Add at least one line before you send it.');
      return;
    }
    setState('sending');
    // Stands in for your own request.
    timer.current = window.setTimeout(() => setState('sent'), 1400);
  };

  return (
    <main className="min-h-dvh bg-background p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Invoice {NUMBER}</h1>
            <Badge variant="soft" tone={state === 'sent' ? 'success' : 'neutral'}>
              <TextMorph>{state === 'sent' ? 'Sent' : 'Draft'}</TextMorph>
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" disabled={locked} onClick={() => setSaved(draft)}>
              <TextMorph>{saved === draft ? 'Saved' : 'Save draft'}</TextMorph>
            </Button>
            <Dialog>
              <DialogTrigger render={<Button variant="outline">Preview</Button>} />
              <DialogContent size="lg">
                <DialogHeader>
                  <DialogTitle>Nordlund & Co, invoice {NUMBER}</DialogTitle>
                  <DialogDescription>This is what the customer gets.</DialogDescription>
                </DialogHeader>
                <DialogBody>
                  <Paper customer={customer} lines={lines} totals={totals} issued={day(issued)} due={day(due)} note={note} money={money} />
                </DialogBody>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        <Form onFormSubmit={send} className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <fieldset disabled={locked} className="m-0 grid min-w-0 gap-4 border-0 p-0">
            <section aria-labelledby="invoice-who" className={card}>
              <h2 id="invoice-who" className="sr-only">
                Customer and dates
              </h2>
              <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_12rem]">
                <div className="min-w-0">
                  <Field name="customer">
                    <FieldLabel>Customer</FieldLabel>
                    <Combobox items={CUSTOMERS} value={customer} onValueChange={(next) => setCustomer(next as Customer | null)} required disabled={locked}>
                      <ComboboxInput placeholder="Search customers" />
                      <ComboboxContent>
                        <ComboboxEmpty>No customer by that name.</ComboboxEmpty>
                        <ComboboxList>
                          {(item: Customer) => (
                            <ComboboxItem key={item.value} value={item} description={item.email}>
                              {item.label}
                            </ComboboxItem>
                          )}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                    <FieldError match="valueMissing">Choose who the invoice is for.</FieldError>
                  </Field>
                  <AutoHeight>
                    {customer ? (
                      <p className="pt-2 text-sm wrap-anywhere text-muted-foreground">
                        {customer.address}
                        <br />
                        {customer.email}
                      </p>
                    ) : null}
                  </AutoHeight>
                </div>
                <Field name="issued">
                  <FieldLabel>Invoice date</FieldLabel>
                  <DatePicker value={issued} onValueChange={(next) => next && setIssued(next)} disabled={locked} />
                </Field>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                <p id="invoice-terms" className="text-sm font-medium">
                  Payment within
                </p>
                <SegmentedControl aria-labelledby="invoice-terms" value={terms} onValueChange={(next) => setTerms(String(next))} disabled={locked}>
                  <SegmentedControlItem value="10" className="min-w-20">10 days</SegmentedControlItem>
                  <SegmentedControlItem value="20" className="min-w-20">20 days</SegmentedControlItem>
                  <SegmentedControlItem value="30" className="min-w-20">30 days</SegmentedControlItem>
                </SegmentedControl>
              </div>
            </section>

            <section aria-labelledby="invoice-lines" className={card}>
              <h2 id="invoice-lines" className="mb-4 text-base font-semibold">
                Lines
              </h2>
              <Lines
                lines={lines}
                locked={locked}
                onLinesChange={(next) => {
                  setLines(next);
                  setProblem('');
                }}
              />
            </section>

            <section className={card}>
              <Field name="note">
                <FieldLabel optional>Note to the customer</FieldLabel>
                <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
              </Field>
            </section>
          </fieldset>

          <section aria-labelledby="invoice-sum" className={`${card} lg:sticky lg:top-8`}>
            <h2 id="invoice-sum" className="text-sm font-medium text-muted-foreground">
              To pay
            </h2>
            <p className="mt-1 text-3xl font-semibold tracking-tight">
              <NumberTicker value={totals.total} format={SEK} />
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Due <TextMorph>{day(due)}</TextMorph>
            </p>
            <AutoHeight>
              <dl ref={rates} className="relative mt-5 grid gap-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt>Without VAT</dt>
                  <dd>
                    <NumberTicker value={totals.net} format={SEK} />
                  </dd>
                </div>
                {totals.vat.map((row) => (
                  <div key={row.rate} className="flex justify-between gap-3">
                    <dt>VAT {row.rate}%</dt>
                    <dd>
                      <NumberTicker value={row.amount} format={SEK} />
                    </dd>
                  </div>
                ))}
              </dl>
            </AutoHeight>

            <AutoHeight>
              {state === 'sent' ? (
                <div className="pt-5">
                  <Button
                    ref={again}
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="w-full"
                    onClick={() => {
                      setState('draft');
                      setSaved('');
                    }}
                  >
                    Edit and send again
                  </Button>
                </div>
              ) : (
                <div className="pt-5">
                  <FormSubmit size="lg" className="w-full" loading={state === 'sending'}>
                    Send invoice
                  </FormSubmit>
                </div>
              )}
            </AutoHeight>
            <p role="alert" className="mt-2 text-sm text-destructive-ink empty:hidden">
              {problem}
            </p>
            <p role="status" className={state === 'draft' ? 'sr-only' : 'mt-3 flex items-start gap-2 text-sm'}>
              {state === 'draft' ? null : (
                <>
                  <StatusIcon status={state === 'sent' ? 'success' : 'pending'} className="mt-0.5" />
                  <span className="min-w-0 wrap-anywhere">
                    {state === 'sent' ? `Sent to ${customer?.email}` : `Sending to ${customer?.email}`}
                  </span>
                </>
              )}
            </p>
          </section>
        </Form>
      </div>
    </main>
  );
}
