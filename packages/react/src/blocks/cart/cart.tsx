'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CheckIcon, TruckIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@snitt-ui/react/alert';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button } from '@snitt-ui/react/button';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { Field, FieldDescription, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@snitt-ui/react/item';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { numberFormat } from '@snitt-ui/react/lib/intl';
import { Link } from '@snitt-ui/react/link';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberField } from '@snitt-ui/react/number-field';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { Progress } from '@snitt-ui/react/progress';
import { Swap } from '@snitt-ui/react/swap';
import { ProductArt, type ArtName } from './product-art.tsx';

interface Product {
  id: string;
  art: ArtName;
  name: string;
  detail: string;
  price: number;
}

interface Line extends Product {
  quantity: number;
  /** Taken out, but still in its place so that it can be put back. */
  removed?: boolean;
}

const CART: Line[] = [
  { id: 'base', art: 'baseLayer', name: 'Wool base layer', detail: 'Charcoal, size M', price: 649, quantity: 1 },
  { id: 'socks', art: 'socks', name: 'Merino socks', detail: 'Two pairs, size 39 to 42', price: 179, quantity: 1 },
  { id: 'beanie', art: 'beanie', name: 'Ribbed wool beanie', detail: 'Rust, one size', price: 249, quantity: 1 },
];

const EXTRAS: Product[] = [
  { id: 'gloves', art: 'gloves', name: 'Liner gloves', detail: 'Black, size M', price: 229 },
  { id: 'bottle', art: 'bottle', name: 'Insulated bottle', detail: '0.75 litres, steel', price: 329 },
];

const FREE_DELIVERY = 1500;
const DELIVERY = 79;
const CODE = 'FJALL10';
const SEK = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } as const;

/** Stands in for your own request. */
const startCheckout = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

export default function Cart() {
  const locale = useLocale();
  const money = (value: number): string => numberFormat(locale, SEK).format(value);
  const [lines, setLines] = useState(CART);
  const [code, setCode] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [checkout, setCheckout] = useState<'idle' | 'starting' | 'started'>('idle');
  const summary = useId();
  const rows = useRef(new Map<string, HTMLElement>());

  useEffect(() => prepareAnnouncer(), []);

  const kept = lines.filter((line) => !line.removed);
  const count = kept.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = kept.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const off = code ? Math.round(subtotal * 0.1) : 0;
  const free = subtotal >= FREE_DELIVERY;
  const total = subtotal - off + (free ? 0 : DELIVERY);
  const extras = EXTRAS.filter((extra) => !lines.some((line) => line.id === extra.id));

  const change = (id: string, next: Partial<Line>): void => {
    setCheckout('idle');
    setLines((all) => all.map((line) => (line.id === id ? { ...line, ...next } : line)));
  };

  /** Removing and putting back both replace the control that was pressed, so focus follows. */
  const setRemoved = (line: Line, removed: boolean): void => {
    flushSync(() => change(line.id, { removed }));
    rows.current.get(line.id)?.querySelector<HTMLElement>(removed ? '[data-undo]' : '[data-remove]')?.focus();
    announce(removed ? `${line.name} removed. Undo is next.` : `${line.name} is back in your cart.`);
  };

  const add = (extra: Product): void => {
    flushSync(() => {
      setCheckout('idle');
      setLines((all) => [...all, { ...extra, quantity: 1 }]);
    });
    // The list of suggestions goes with its last row, and focus would go with it.
    if (extras.length === 1) rows.current.get(extra.id)?.querySelector<HTMLElement>('[data-remove]')?.focus();
    announce(`${extra.name} added to your cart.`);
  };

  const restore = (): void => {
    flushSync(() => setLines((all) => all.map((line) => ({ ...line, removed: false }))));
    rows.current.values().next().value?.querySelector<HTMLElement>('[data-remove]')?.focus();
  };

  const apply = (values: Record<string, unknown>): void => {
    const written = String(values.code).trim().toUpperCase();
    if (written !== CODE) {
      setErrors({ code: written ? 'That code does not work. Check the spelling.' : 'Write the code first.' });
      return;
    }
    setErrors({});
    setCode(written);
    announce(`Code ${written} added. It takes 10% off.`);
  };

  const pay = async (): Promise<void> => {
    setCheckout('starting');
    await startCheckout();
    setCheckout('started');
  };

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 md:py-14">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="grid gap-1">
            <p className="text-sm text-muted-foreground">Nordlund & Co</p>
            <h1 className="text-3xl font-semibold tracking-tight">Your cart</h1>
          </div>
          <Link href="#shop" className="text-sm">
            Continue shopping
          </Link>
        </header>

        {count === 0 ? (
          <Empty className="max-w-none rounded-2xl bg-card py-20">
            <EmptyMedia>
              <EmptyArt name="start" />
            </EmptyMedia>
            <EmptyTitle>Your cart is empty</EmptyTitle>
            <EmptyDescription>Nothing is lost yet. You can put back what you just took out.</EmptyDescription>
            <EmptyActions>
              <Button autoFocus onClick={restore}>
                Put everything back
              </Button>
            </EmptyActions>
          </Empty>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="grid min-w-0 gap-8">
              <div className="min-w-0">
                <div className="mb-[var(--cut,2px)] grid gap-3 rounded-t-2xl rounded-b-[var(--radius-cut)] bg-card p-4 sm:px-5">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <Swap value={free} effect="pop" aria-hidden="true">
                      {free ? <CheckIcon className="size-4 text-success-ink" /> : <TruckIcon className="size-4 rtl:-scale-x-100" />}
                    </Swap>
                    {/* The amount leads the sentence, also on a page that runs the other way. */}
                    <span dir="auto">
                      {free ? (
                        'Delivery is free'
                      ) : (
                        <>
                          <NumberTicker value={FREE_DELIVERY - subtotal} format={SEK} /> more for free delivery
                        </>
                      )}
                    </span>
                  </p>
                  <Progress value={Math.min(subtotal, FREE_DELIVERY)} max={FREE_DELIVERY} aria-label="Towards free delivery" />
                </div>

                <ItemGroup aria-label="In your cart" className="*:first:rounded-t-[var(--radius-cut)]!">
                  {lines.map((line) => (
                    <Item key={line.id} className="rounded-b-[inherit] px-4 py-0 sm:px-5">
                      <AutoHeight className="w-full">
                        <div
                          ref={(node) => {
                            if (node) rows.current.set(line.id, node);
                          }}
                        >
                          {line.removed ? (
                            <div className="flex items-center justify-between gap-3 py-2.5 transition-opacity duration-200 starting:opacity-0">
                              <p className="min-w-0 text-muted-foreground wrap-anywhere">Removed {line.name}</p>
                              <Button data-undo variant="outline" size="sm" aria-label={`Undo removing ${line.name}`} onClick={() => setRemoved(line, false)}>
                                Undo
                              </Button>
                            </div>
                          ) : (
                            <div className="flex gap-4 py-4 transition-opacity duration-200 starting:opacity-0">
                              <ProductArt name={line.art} className="size-16 sm:size-24" />
                              <div className="flex min-w-0 flex-1 flex-col gap-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h2 className="text-base leading-snug font-medium wrap-anywhere">{line.name}</h2>
                                    <p className="text-muted-foreground">{line.detail}</p>
                                    {line.quantity > 1 ? <p className="text-muted-foreground tabular-nums">{money(line.price)} each</p> : null}
                                  </div>
                                  <span className="shrink-0 text-base font-semibold">
                                    <NumberTicker value={line.price * line.quantity} format={SEK} />
                                  </span>
                                </div>
                                <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                                  <NumberField
                                    size="sm"
                                    className="w-28"
                                    aria-label={`Quantity of ${line.name}`}
                                    min={1}
                                    max={9}
                                    value={line.quantity}
                                    onValueChange={(quantity) => change(line.id, { quantity: quantity ?? 1 })}
                                  />
                                  <Button
                                    data-remove
                                    variant="ghost"
                                    size="sm"
                                    className="-me-2 text-muted-foreground"
                                    aria-label={`Remove ${line.name}`}
                                    onClick={() => setRemoved(line, true)}
                                  >
                                    Remove
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </AutoHeight>
                    </Item>
                  ))}
                </ItemGroup>
              </div>

              <AutoHeight>
                {extras.length ? (
                  <section aria-labelledby={`${summary}extras`} className="grid gap-3">
                    <h2 id={`${summary}extras`} className="text-base font-semibold tracking-tight">
                      Good to have in the cold
                    </h2>
                    <ItemGroup>
                      {extras.map((extra) => (
                        <Item key={extra.id} className="sm:px-5">
                          <ProductArt name={extra.art} className="size-12" />
                          <ItemContent>
                            <ItemTitle>{extra.name}</ItemTitle>
                            <ItemDescription>
                              {extra.detail}, {money(extra.price)}
                            </ItemDescription>
                          </ItemContent>
                          <Button variant="outline" size="sm" className="ms-auto" aria-label={`Add ${extra.name}`} onClick={() => add(extra)}>
                            Add
                          </Button>
                        </Item>
                      ))}
                    </ItemGroup>
                  </section>
                ) : null}
              </AutoHeight>
            </div>

            <aside aria-labelledby={summary} className="grid min-w-0 gap-[var(--cut,2px)] lg:sticky lg:top-6">
              <div className="grid gap-4 rounded-t-2xl rounded-b-[var(--radius-cut)] bg-card p-5 text-sm">
                <h2 id={summary} className="text-base font-semibold tracking-tight">
                  Summary
                </h2>
                <AutoHeight>
                  <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
                    <dt className="text-muted-foreground">
                      <NumberTicker value={count} /> {count === 1 ? 'item' : 'items'}
                    </dt>
                    <dd className="text-end">
                      <NumberTicker value={subtotal} format={SEK} />
                    </dd>
                    {code ? (
                      <>
                        <dt className="text-muted-foreground transition-opacity duration-200 starting:opacity-0">Discount, 10%</dt>
                        <dd className="text-end text-success-ink transition-opacity duration-200 starting:opacity-0">
                          <NumberTicker value={-off} format={SEK} />
                        </dd>
                      </>
                    ) : null}
                    <dt className="text-muted-foreground">Delivery</dt>
                    <dd className="text-end">{free ? 'Free' : money(DELIVERY)}</dd>
                  </dl>
                </AutoHeight>
              </div>

              <div className="rounded-[var(--radius-cut)] bg-card p-5 text-sm">
                <AutoHeight>
                  {code ? (
                    <div className="flex items-center justify-between gap-3 transition-opacity duration-200 starting:opacity-0">
                      <p className="min-w-0 wrap-anywhere">
                        <span className="font-medium">{code}</span> is added
                      </p>
                      <Button variant="ghost" size="sm" className="-me-2" autoFocus aria-label={`Remove code ${code}`} onClick={() => setCode(null)}>
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <Form errors={errors} onFormSubmit={apply}>
                      <Field name="code">
                        <FieldLabel>Discount code</FieldLabel>
                        <div className="flex gap-2">
                          <Input autoCapitalize="characters" autoComplete="off" />
                          <FormSubmit variant="outline">Apply</FormSubmit>
                        </div>
                        <FieldDescription>Try {CODE} in this example.</FieldDescription>
                        <FieldError />
                      </Field>
                    </Form>
                  )}
                </AutoHeight>
              </div>

              <div className="rounded-t-[var(--radius-cut)] rounded-b-2xl bg-card p-5">
                {/* The total starts its own line, so that its digits roll from a fixed edge. */}
                <p>
                  <span className="block text-muted-foreground">Total</span>
                  <span className="text-3xl font-semibold tracking-tight">
                    <NumberTicker value={total} format={SEK} />
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Includes {money(total * 0.2)} VAT</p>
                <Button size="lg" className="mt-4 w-full" loading={checkout === 'starting'} onClick={() => void pay()}>
                  Go to checkout
                </Button>
                <AutoHeight>
                  {checkout === 'started' ? (
                    <Alert tone="success" className="mt-4">
                      <AlertTitle>Your cart is saved</AlertTitle>
                      <AlertDescription>This example stops here. Your own checkout opens at this point.</AlertDescription>
                    </Alert>
                  ) : null}
                </AutoHeight>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
