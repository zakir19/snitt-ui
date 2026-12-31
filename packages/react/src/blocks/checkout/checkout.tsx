'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Alert, AlertDescription } from '@snitt-ui/react/alert';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button } from '@snitt-ui/react/button';
import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { numberFormat } from '@snitt-ui/react/lib/intl';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { AddressForm, COUNTRIES, EMPTY_ADDRESS } from './address-form.tsx';
import { OrderSummary, type Line } from './order-summary.tsx';

const BASKET: Line[] = [
  { id: 'shell', name: 'Fjäll shell jacket', detail: 'Moss green, size M', price: 2495, quantity: 1 },
  { id: 'base', name: 'Wool base layer', detail: 'Charcoal, size M', price: 649, quantity: 1 },
  { id: 'socks', name: 'Merino socks', detail: 'Two pairs, size 39 to 42', price: 179, quantity: 2 },
];

const DELIVERY = {
  home: { title: 'To your door', text: 'In 1 to 2 working days.', price: 79 },
  locker: { title: 'Parcel locker', text: 'By your nearest station, in 1 to 2 working days.', price: 49 },
  shop: { title: 'Collect in the shop', text: 'Drottninggatan, ready tomorrow.', price: 0 },
};

const PAYMENT = {
  card: { title: 'Card', text: 'Visa or Mastercard.' },
  swish: { title: 'Swish', text: 'Approve it on your phone.' },
  invoice: { title: 'Invoice', text: 'Pay within 30 days.' },
};

const STEPS = ['Address', 'Delivery', 'Payment'] as const;

/** Stands in for your own order request. */
const placeOrder = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 1200));

/** One step of the block. Open it is a form, done it folds to what you chose. */
function Step({
  number,
  title,
  open,
  done,
  summary,
  onEdit,
  headingRef,
  children,
}: {
  number: number;
  title: string;
  open: boolean;
  done: boolean;
  summary: ReactNode;
  /** Leave it out when the step can no longer be changed. */
  onEdit?: () => void;
  headingRef: (node: HTMLHeadingElement | null) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <li
      data-open={open || undefined}
      className="rounded-2xl bg-card text-card-foreground [transition:border-radius_var(--spring-loose),translate_var(--spring-pop)] data-open:rounded-3xl motion-reduce:transition-none"
    >
      <section aria-labelledby={id} className="px-5 py-4 sm:px-7">
        <div className="flex min-h-8 items-center gap-3">
          {/* The number sits in the ring until the step is done, when the disc and its tick take its place. */}
          <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center *:[grid-area:1/1]">
            <StatusIcon status={done && !open ? 'success' : 'idle'} className={open ? 'size-6 text-foreground' : 'size-6'} />
            <span
              className={`text-xs font-semibold tabular-nums transition-opacity duration-150 ${done && !open ? 'opacity-0' : open ? '' : 'text-muted-foreground'}`}
            >
              {number}
            </span>
          </span>
          <h2
            id={id}
            ref={headingRef}
            tabIndex={-1}
            className={`min-w-0 flex-1 rounded-sm text-base font-semibold tracking-tight sn-focus ${open || done ? '' : 'text-muted-foreground'}`}
          >
            {title}
            <span className="sr-only">{open ? ', current step' : done ? ', done' : ', not yet'}</span>
          </h2>
          {done && !open && onEdit ? (
            <Button variant="ghost" size="sm" aria-label={`Change ${title.toLowerCase()}`} onClick={onEdit}>
              Change
            </Button>
          ) : null}
        </div>
        <AutoHeight>
          {/* The answer is there at once and the box closes up under it. A form fades in as the box makes room. */}
          {open ? (
            <div className="pt-4 pb-2 transition-opacity duration-200 starting:opacity-0">{children}</div>
          ) : done ? (
            <div className="ps-9 text-sm text-muted-foreground wrap-anywhere">{summary}</div>
          ) : null}
        </AutoHeight>
      </section>
    </li>
  );
}

export default function Checkout() {
  const locale = useLocale();
  const money = (value: number): string => numberFormat(locale, { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(value);

  const [lines, setLines] = useState(BASKET);
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [delivery, setDelivery] = useState<keyof typeof DELIVERY>('home');
  const [payment, setPayment] = useState<keyof typeof PAYMENT>('card');
  const [discount, setDiscount] = useState<string | null>(null);
  /** Which step is open. 3 means that all of them are folded. */
  const [step, setStep] = useState(0);
  const [done, setDone] = useState([false, false, false]);
  const [order, setOrder] = useState<'filling' | 'placing' | 'placed'>('filling');
  const headings = useRef<(HTMLHeadingElement | null)[]>([]);
  const thanks = useRef<HTMLHeadingElement>(null);

  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const off = discount ? Math.round(subtotal * 0.1) : 0;
  const shipping = DELIVERY[delivery].price;
  const total = subtotal - off + shipping;

  const open = (next: number): void => {
    flushSync(() => setStep(next));
    headings.current[next]?.focus();
  };

  const complete = (index: number): void => {
    const all = done.map((value, at) => value || at === index);
    const next = all.indexOf(false);
    flushSync(() => setDone(all));
    if (next >= 0) open(next);
    else {
      flushSync(() => setStep(3));
      document.getElementById('place-order')?.focus();
    }
  };

  const nextLabel = (index: number): string => {
    const next = done.findIndex((value, at) => !value && at !== index);
    return next < 0 ? 'Review order' : `Continue to ${STEPS[next]!.toLowerCase()}`;
  };

  const submit = async (): Promise<void> => {
    setOrder('placing');
    await placeOrder();
    flushSync(() => setOrder('placed'));
    thanks.current?.focus();
  };

  const restart = (): void => {
    setLines(BASKET);
    setAddress(EMPTY_ADDRESS);
    setDelivery('home');
    setPayment('card');
    setDiscount(null);
    setDone([false, false, false]);
    setOrder('filling');
    flushSync(() => setStep(0));
    headings.current[0]?.focus();
  };

  const edit = (index: number) => (order === 'filling' ? () => open(index) : undefined);

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 md:py-12">
        <header className="mb-8 grid gap-1">
          <p className="text-sm text-muted-foreground">Nordlund & Co</p>
          <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>
        </header>

        {lines.length === 0 ? (
          <Empty className="rounded-2xl bg-card py-16">
            <EmptyMedia>
              <EmptyArt name="start" />
            </EmptyMedia>
            <EmptyTitle>Your basket is empty</EmptyTitle>
            <EmptyDescription>Add something from the shop and it shows up here.</EmptyDescription>
            <EmptyActions>
              <Button autoFocus onClick={() => setLines(BASKET)}>
                Put the items back
              </Button>
            </EmptyActions>
          </Empty>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
            <div className="order-2 min-w-0 lg:order-1">
              <AutoHeight>
                {order === 'placed' ? (
                  <div className="grid justify-items-start gap-4 rounded-3xl bg-card p-6 text-card-foreground transition-opacity duration-300 sm:p-8 starting:opacity-0">
                    <Arrived />
                    <div className="grid gap-1.5">
                      <h2 ref={thanks} tabIndex={-1} className="rounded-sm text-xl font-semibold tracking-tight text-balance sn-focus">
                        Thank you, {address.name.split(' ')[0]}
                      </h2>
                      <p className="text-pretty text-muted-foreground wrap-anywhere">
                        Order 4817 is on its way to being packed. A receipt goes to {address.email}.
                      </p>
                    </div>
                    <p className="text-sm text-pretty text-muted-foreground">
                      This is an example, so no order was made and nothing was charged.
                    </p>
                    <Button variant="outline" onClick={restart}>
                      Start again
                    </Button>
                  </div>
                ) : null}
              </AutoHeight>

              <ol className={`sn-cut-y sn-split-y list-none ${order === 'placed' ? 'mt-3' : ''}`}>
                <Step
                  number={1}
                  title="Address"
                  open={step === 0}
                  done={done[0]!}
                  onEdit={edit(0)}
                  headingRef={(node) => void (headings.current[0] = node)}
                  summary={
                    <>
                      {address.name}, {address.street}, {address.postcode} {address.city},{' '}
                      {COUNTRIES[address.country as keyof typeof COUNTRIES]}
                    </>
                  }
                >
                  <AddressForm address={address} onAddressChange={setAddress} submitLabel={nextLabel(0)} onDone={() => complete(0)} />
                </Step>

                <Step
                  number={2}
                  title="Delivery"
                  open={step === 1}
                  done={done[1]!}
                  onEdit={edit(1)}
                  headingRef={(node) => void (headings.current[1] = node)}
                  summary={`${DELIVERY[delivery].title}. ${DELIVERY[delivery].text}`}
                >
                  <Form onFormSubmit={() => complete(1)} className="grid gap-5">
                    <ChoiceCardGroup
                      aria-label="Delivery"
                      value={delivery}
                      onValueChange={(value) => setDelivery(value as keyof typeof DELIVERY)}
                    >
                      {Object.entries(DELIVERY).map(([key, option]) => (
                        <ChoiceCard key={key} value={key}>
                          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <ChoiceCardTitle>{option.title}</ChoiceCardTitle>
                            <span className="font-medium text-foreground tabular-nums">{option.price ? money(option.price) : 'Free'}</span>
                          </span>
                          <ChoiceCardDescription>{option.text}</ChoiceCardDescription>
                        </ChoiceCard>
                      ))}
                    </ChoiceCardGroup>
                    <FormSubmit size="lg" className="w-full sm:w-auto sm:justify-self-end">
                      {nextLabel(1)}
                    </FormSubmit>
                  </Form>
                </Step>

                <Step
                  number={3}
                  title="Payment"
                  open={step === 2}
                  done={done[2]!}
                  onEdit={edit(2)}
                  headingRef={(node) => void (headings.current[2] = node)}
                  summary={`${PAYMENT[payment].title}. ${PAYMENT[payment].text}`}
                >
                  <Form onFormSubmit={() => complete(2)} className="grid gap-5">
                    <Alert tone="info">
                      <AlertDescription>
                        This is an example. No money moves and no card details are asked for. Your payment provider’s form goes here.
                      </AlertDescription>
                    </Alert>
                    <ChoiceCardGroup
                      aria-label="Payment method"
                      value={payment}
                      onValueChange={(value) => setPayment(value as keyof typeof PAYMENT)}
                    >
                      {Object.entries(PAYMENT).map(([key, option]) => (
                        <ChoiceCard key={key} value={key}>
                          <ChoiceCardTitle>{option.title}</ChoiceCardTitle>
                          <ChoiceCardDescription>{option.text}</ChoiceCardDescription>
                        </ChoiceCard>
                      ))}
                    </ChoiceCardGroup>
                    <FormSubmit size="lg" className="w-full sm:w-auto sm:justify-self-end">
                      {nextLabel(2)}
                    </FormSubmit>
                  </Form>
                </Step>
              </ol>

              <AutoHeight>
                {step === 3 && order !== 'placed' ? (
                  <div className="grid gap-2 pt-5 transition-opacity duration-200 starting:opacity-0">
                    <Button id="place-order" size="lg" className="w-full" loading={order === 'placing'} onClick={() => void submit()}>
                      <TextMorph>{`Place order, ${money(total)}`}</TextMorph>
                    </Button>
                    <p className="text-center text-sm text-muted-foreground">Example order. Nothing is charged.</p>
                  </div>
                ) : null}
              </AutoHeight>
            </div>

            <OrderSummary
              className="order-1 min-w-0 lg:top-6 lg:order-2 lg:[@media(min-height:50rem)]:sticky"
              lines={lines}
              onLinesChange={setLines}
              locked={order !== 'filling'}
              count={count}
              subtotal={subtotal}
              shipping={shipping}
              discount={discount}
              onDiscountChange={setDiscount}
              off={off}
              total={total}
              money={money}
            />
          </div>
        )}
      </div>
    </main>
  );
}

/** Waits a beat and then draws its tick, once it is there to be seen. */
function Arrived() {
  const [status, setStatus] = useState<'pending' | 'success'>('pending');
  useEffect(() => {
    const timer = setTimeout(() => setStatus('success'), 450);
    return () => clearTimeout(timer);
  }, []);
  return <StatusIcon status={status} label="Order placed" className="size-12" />;
}
