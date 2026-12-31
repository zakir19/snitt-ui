'use client';

import { useEffect, useRef, useState } from 'react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button } from '@snitt-ui/react/button';
import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@snitt-ui/react/input-group';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { numberFormat } from '@snitt-ui/react/lib/intl';
import { NumberField } from '@snitt-ui/react/number-field';
import { Stepper, StepperContent, StepperItem, StepperList, StepperTitle, StepperTrigger } from '@snitt-ui/react/stepper';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { ShopPreview, type Part, type Shop } from './preview.tsx';

const STEPS = ['Shop', 'Look', 'Product', 'Delivery'];
const PARTS: Part[] = ['name', 'look', 'product', 'delivery'];

// A shop's own colour is what the owner picks, so these are data and not theme tokens.
const COLOURS = [
  { name: 'Forest', value: '#2f6b4f' }, // lint-ok: raw-color - the input of the theme engine
  { name: 'Fjord', value: '#1f5f8b' }, // lint-ok: raw-color - the input of the theme engine
  { name: 'Rust', value: '#a8481f' }, // lint-ok: raw-color - the input of the theme engine
  { name: 'Heather', value: '#7a4a8c' }, // lint-ok: raw-color - the input of the theme engine
];

const slug = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export default function Onboarding() {
  const locale = useLocale();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('Nordlund & Co');
  /** Follows the name until it is written by hand. */
  const [ownAddress, setOwnAddress] = useState<string | null>(null);
  const [brand, setBrand] = useState(COLOURS[0]!.value);
  const [front, setFront] = useState<Shop['front']>('one');
  const [product, setProduct] = useState('');
  const [price, setPrice] = useState<number | null>(null);
  const [delivery, setDelivery] = useState<string[]>(['home', 'locker']);
  const [freeFrom, setFreeFrom] = useState<number | null>(800);
  const [state, setState] = useState<'setting-up' | 'opening' | 'open'>('setting-up');
  const [problem, setProblem] = useState('');
  const timer = useRef(0);
  const done = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (state === 'open') done.current?.focus();
  }, [state]);

  const address = ownAddress ?? slug(name);
  const money = numberFormat(locale, { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 });
  const shop: Shop = {
    name,
    address,
    brand,
    front,
    product,
    price: price === null ? '' : money.format(price),
    delivery,
  };
  const open = state === 'open';

  const openShop = (): void => {
    if (!delivery.length) {
      setProblem('Choose at least one way for customers to get their order.');
      return;
    }
    setState('opening');
    // Stands in for your own request.
    timer.current = window.setTimeout(() => setState('open'), 1200);
  };

  const heading = 'text-xl font-semibold tracking-tight outline-none'; // lint-ok: outline - focused by the stepper, not by a person
  const back = (
    <Button type="button" variant="secondary" size="lg" onClick={() => setStep(step - 1)}>
      Back
    </Button>
  );
  const footer = (
    <div className="mt-8 flex justify-between gap-3">
      {back}
      <FormSubmit size="lg" className="min-w-32">
        Continue
      </FormSubmit>
    </div>
  );

  return (
    <main className="min-h-dvh bg-background p-4 sm:p-6 lg:p-10">
      <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
        <section aria-labelledby="onboarding-title" className="rounded-3xl bg-card p-6 text-card-foreground sm:p-8">
          <h1 id="onboarding-title" className="text-2xl font-semibold tracking-tight text-balance">
            Set up your shop
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Four short steps. You can change all of it later.</p>

          {/* Room around the edge, so focus rings are not cut off. */}
          <AutoHeight className="-mx-2 -mb-2">
            <div className="px-2 pb-2">
              <Stepper value={open ? 5 : step} onValueChange={(next) => (state === 'setting-up' ? setStep(next) : undefined)} className="mt-6 gap-8">
                {/* Four numbers and a name do not fit the narrowest phones. The heading below says the name. */}
                <StepperList className="@max-[18rem]/stepper:[&_[data-slot=stepper-text]]:sr-only">
                  {STEPS.map((title) => (
                    <StepperItem key={title} disabled={state !== 'setting-up'}>
                      <StepperTrigger>
                        <StepperTitle>{title}</StepperTitle>
                      </StepperTrigger>
                    </StepperItem>
                  ))}
                </StepperList>

                <StepperContent step={1}>
                  <Form onFormSubmit={() => setStep(2)}>
                    <h2 className={heading}>Name your shop</h2>
                    <FieldGroup className="mt-5">
                      <Field name="shop">
                        <FieldLabel>Shop name</FieldLabel>
                        <Input value={name} onChange={(event) => setName(event.target.value)} required autoComplete="organization" maxLength={40} />
                        <FieldError match="valueMissing">Write what your shop is called.</FieldError>
                      </Field>
                      <Field name="address">
                        <FieldLabel>Web address</FieldLabel>
                        <InputGroup dir="ltr">
                          <InputGroupInput
                            value={address}
                            onChange={(event) => setOwnAddress(event.target.value.toLowerCase())}
                            required
                            pattern="[a-z0-9\-]+"
                            autoComplete="off"
                            spellCheck={false}
                          />
                          <InputGroupAddon align="inline-end">
                            <InputGroupText>.example</InputGroupText>
                          </InputGroupAddon>
                        </InputGroup>
                        <FieldDescription>This is where customers find you.</FieldDescription>
                        <FieldError match="valueMissing">Write an address for your shop.</FieldError>
                        <FieldError match="patternMismatch">Use only letters a to z, numbers and hyphens.</FieldError>
                      </Field>
                    </FieldGroup>
                    <div className="mt-8 flex justify-end">
                      <FormSubmit size="lg" className="min-w-32">
                        Continue
                      </FormSubmit>
                    </div>
                  </Form>
                </StepperContent>

                <StepperContent step={2}>
                  <Form onFormSubmit={() => setStep(3)}>
                    <h2 className={heading}>Choose a look</h2>
                    <div className="mt-5 grid gap-6">
                      <div className="grid gap-2">
                        <p id="onboarding-colour" className="text-sm font-medium">
                          Shop colour
                        </p>
                        <SegmentedControl
                          aria-labelledby="onboarding-colour"
                          value={brand}
                          onValueChange={(next) => setBrand(String(next))}
                          size="lg"
                          className="w-full"
                        >
                          {COLOURS.map((colour) => (
                            <SegmentedControlItem key={colour.value} value={colour.value} className="min-w-0 flex-1 gap-2 px-2">
                              <span
                                aria-hidden="true"
                                className="size-4 shrink-0 rounded-full border border-background"
                                style={{ backgroundColor: colour.value }}
                              />
                              <span className="truncate max-sm:sr-only">{colour.name}</span>
                            </SegmentedControlItem>
                          ))}
                        </SegmentedControl>
                      </div>
                      <div className="grid gap-2">
                        <p id="onboarding-front" className="text-sm font-medium">
                          Front page
                        </p>
                        <ChoiceCardGroup
                          aria-labelledby="onboarding-front"
                          value={front}
                          onValueChange={(next) => setFront(next as Shop['front'])}
                        >
                          <ChoiceCard value="one">
                            <ChoiceCardTitle>One product, large</ChoiceCardTitle>
                            <ChoiceCardDescription>For a new season or a best seller.</ChoiceCardDescription>
                          </ChoiceCard>
                          <ChoiceCard value="grid">
                            <ChoiceCardTitle>Several side by side</ChoiceCardTitle>
                            <ChoiceCardDescription>For a shop with a wider range.</ChoiceCardDescription>
                          </ChoiceCard>
                        </ChoiceCardGroup>
                      </div>
                    </div>
                    {footer}
                  </Form>
                </StepperContent>

                <StepperContent step={3}>
                  <Form onFormSubmit={() => setStep(4)}>
                    <h2 className={heading}>Add your first product</h2>
                    <FieldGroup className="mt-5">
                      <Field name="product">
                        <FieldLabel>Product name</FieldLabel>
                        <Input
                          value={product}
                          onChange={(event) => setProduct(event.target.value)}
                          required
                          placeholder="Fjäll shell jacket"
                          autoComplete="off"
                          maxLength={60}
                        />
                        <FieldError match="valueMissing">Write what the product is called.</FieldError>
                      </Field>
                      <Field name="price">
                        <FieldLabel>Price with VAT</FieldLabel>
                        <NumberField
                          value={price}
                          onValueChange={setPrice}
                          required
                          min={1}
                          format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
                          placeholder="0 kr"
                          className="w-48"
                        />
                        <FieldError match="valueMissing">Write what it costs.</FieldError>
                      </Field>
                    </FieldGroup>
                    {footer}
                  </Form>
                </StepperContent>

                <StepperContent step={4}>
                  <Form onFormSubmit={openShop}>
                    <h2 className={heading}>Set up delivery</h2>
                    <FieldGroup className="mt-5">
                      <div className="grid gap-2">
                        <p id="onboarding-ways" className="text-sm font-medium">
                          How customers get their order
                        </p>
                        <ChoiceCardGroup
                          multiple
                          aria-labelledby="onboarding-ways"
                          aria-describedby={problem ? 'onboarding-problem' : undefined}
                          value={delivery}
                          onValueChange={(next) => {
                            setDelivery(next);
                            setProblem('');
                          }}
                        >
                          <ChoiceCard value="home">
                            <ChoiceCardTitle>Home delivery</ChoiceCardTitle>
                            <ChoiceCardDescription>In 1 to 2 working days. 79 kr.</ChoiceCardDescription>
                          </ChoiceCard>
                          <ChoiceCard value="locker">
                            <ChoiceCardTitle>Parcel locker</ChoiceCardTitle>
                            <ChoiceCardDescription>By the nearest station. 49 kr.</ChoiceCardDescription>
                          </ChoiceCard>
                          <ChoiceCard value="collect">
                            <ChoiceCardTitle>Collect in the shop</ChoiceCardTitle>
                            <ChoiceCardDescription>Ready the next day. Free.</ChoiceCardDescription>
                          </ChoiceCard>
                        </ChoiceCardGroup>
                        <p id="onboarding-problem" role="alert" className="text-sm text-destructive-ink empty:hidden">
                          {problem}
                        </p>
                      </div>
                      <Field name="free">
                        <FieldLabel optional>Free delivery from</FieldLabel>
                        <NumberField
                          value={freeFrom}
                          onValueChange={setFreeFrom}
                          min={0}
                          format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
                          className="w-48"
                        />
                        <FieldDescription>Leave it empty to always charge for delivery.</FieldDescription>
                      </Field>
                    </FieldGroup>
                    <div className="mt-8 flex justify-between gap-3">
                      {back}
                      <FormSubmit size="lg" className="min-w-32" loading={state === 'opening'}>
                        Open shop
                      </FormSubmit>
                    </div>
                  </Form>
                </StepperContent>
              </Stepper>

              {state === 'setting-up' ? null : (
                <div role="status" className={open ? 'mt-8 flex items-start gap-3' : 'sr-only'}>
                  <StatusIcon status={open ? 'success' : 'pending'} className="mt-0.5 size-6" />
                  {open ? (
                    <div>
                      <h2 ref={done} tabIndex={-1} className={heading}>
                        Your shop is open
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        <span dir="ltr">{address}.example</span> is taking orders
                        {freeFrom === null ? '.' : `, with free delivery from ${money.format(freeFrom)}.`}
                      </p>
                      <Button
                        variant="secondary"
                        className="mt-4"
                        onClick={() => {
                          setState('setting-up');
                          setStep(1);
                        }}
                      >
                        Change the setup
                      </Button>
                    </div>
                  ) : (
                    <p>Opening your shop</p>
                  )}
                </div>
              )}
            </div>
          </AutoHeight>
        </section>

        <section aria-labelledby="onboarding-preview" className="min-w-0 lg:sticky lg:top-10">
          <h2 id="onboarding-preview" className="mb-3 text-sm font-medium text-muted-foreground">
            Preview
          </h2>
          <ShopPreview shop={shop} editing={open ? null : PARTS[step - 1]!} open={open} />
        </section>
      </div>
    </main>
  );
}
