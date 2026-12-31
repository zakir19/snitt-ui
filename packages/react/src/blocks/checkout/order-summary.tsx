'use client';

import { useId, useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@snitt-ui/react/item';
import { NumberField } from '@snitt-ui/react/number-field';
import { NumberTicker } from '@snitt-ui/react/number-ticker';

export interface Line {
  id: string;
  name: string;
  detail: string;
  price: number;
  quantity: number;
}

const SEK = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } as const;

export interface OrderSummaryProps {
  lines: Line[];
  onLinesChange: (lines: Line[]) => void;
  /** The order is on its way or placed, so nothing can be changed. */
  locked: boolean;
  count: number;
  subtotal: number;
  shipping: number;
  discount: string | null;
  onDiscountChange: (code: string | null) => void;
  off: number;
  total: number;
  money: (value: number) => string;
  className?: string;
}

/** What is being bought and what it costs. On a phone it folds into one line. */
export function OrderSummary({
  lines,
  onLinesChange,
  locked,
  count,
  subtotal,
  shipping,
  discount,
  onDiscountChange,
  off,
  total,
  money,
  className,
}: OrderSummaryProps) {
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const id = useId();
  const heading = useId();

  const apply = (values: Record<string, unknown>): void => {
    const code = String(values.code).trim().toUpperCase();
    if (code === 'FJALL10') {
      setErrors({});
      onDiscountChange(code);
    } else setErrors({ code: code ? 'That code does not work. Check the spelling.' : 'Write the code first.' });
  };

  return (
    <aside aria-labelledby={heading} className={className}>
      <Button
        variant="ghost"
        size="lg"
        className="w-full rounded-2xl bg-card px-5 text-sm lg:hidden *:w-full *:justify-between"
        aria-expanded={shown}
        aria-controls={id}
        onClick={() => setShown(!shown)}
      >
        <span className="flex items-center gap-2">
          {shown ? 'Hide your order' : 'Show your order'}
          <ChevronDownIcon
            aria-hidden="true"
            className={`[transition:rotate_var(--spring-pop)] motion-reduce:transition-none ${shown ? 'rotate-180' : ''}`}
          />
        </span>
        <span className="font-semibold">
          <NumberTicker value={total} format={SEK} />
        </span>
      </Button>

      <AutoHeight>
        <div id={id} className={`${shown ? '' : 'hidden'} pt-3 lg:block lg:pt-0`}>
          <h2 id={heading} className="mb-3 flex items-baseline justify-between gap-3 text-base font-semibold tracking-tight">
            Your order
            <span dir="auto" className="text-sm font-normal text-muted-foreground">
              <NumberTicker value={count} /> {count === 1 ? 'item' : 'items'}
            </span>
          </h2>

          <ItemGroup>
            {lines.map((line) => (
              <Item key={line.id} className="items-start">
                <ItemContent className="basis-36">
                  <ItemTitle>{line.name}</ItemTitle>
                  <ItemDescription>{line.detail}</ItemDescription>
                </ItemContent>
                <span className="ms-auto font-medium">
                  <NumberTicker value={line.price * line.quantity} format={SEK} />
                </span>
                {locked ? (
                  <p className="w-full text-muted-foreground">Quantity {line.quantity}</p>
                ) : (
                  <div className="flex w-full items-center justify-between gap-3">
                    <NumberField
                      size="sm"
                      className="w-28"
                      aria-label={`Quantity of ${line.name}`}
                      min={1}
                      max={9}
                      value={line.quantity}
                      onValueChange={(quantity) =>
                        onLinesChange(lines.map((other) => (other.id === line.id ? { ...other, quantity: quantity ?? 1 } : other)))
                      }
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-me-2 text-muted-foreground"
                      aria-label={`Remove ${line.name}`}
                      onClick={() => onLinesChange(lines.filter((other) => other.id !== line.id))}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </Item>
            ))}
          </ItemGroup>

          <div className="mt-3 grid gap-4 rounded-xl bg-card p-4 text-sm text-card-foreground">
            {locked ? null : discount ? (
              <div className="flex items-center justify-between gap-3">
                <p>
                  <span className="font-medium">{discount}</span> takes 10% off the items.
                </p>
                <Button variant="ghost" size="sm" className="-me-2" onClick={() => onDiscountChange(null)}>
                  Remove code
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
                  <FieldDescription>Try FJALL10 in this example.</FieldDescription>
                  <FieldError />
                </Field>
              </Form>
            )}
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
              <dt className="text-muted-foreground">Items</dt>
              <dd className="text-end">
                <NumberTicker value={subtotal} format={SEK} />
              </dd>
              {off ? (
                <>
                  <dt className="text-muted-foreground">Discount</dt>
                  <dd className="text-end text-success-ink">{money(-off)}</dd>
                </>
              ) : null}
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="text-end">{shipping ? <NumberTicker value={shipping} format={SEK} /> : 'Free'}</dd>
              <dt className="mt-2 text-base font-semibold">Total</dt>
              <dd className="mt-2 text-end text-xl font-semibold tracking-tight">
                <NumberTicker value={total} format={SEK} />
              </dd>
              <dt className="sr-only">Tax</dt>
              <dd className="col-span-2 text-muted-foreground">Includes {money(total * 0.2)} VAT.</dd>
            </dl>
          </div>
        </div>
      </AutoHeight>
    </aside>
  );
}
