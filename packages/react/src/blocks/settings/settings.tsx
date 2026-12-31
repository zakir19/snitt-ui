'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ActionBar, ActionBarButton } from '@snitt-ui/react/action-bar';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form } from '@snitt-ui/react/form';
import { HoldButton } from '@snitt-ui/react/hold-button';
import { Input } from '@snitt-ui/react/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@snitt-ui/react/item';
import { NativeSelect, NativeSelectOption } from '@snitt-ui/react/native-select';
import { NumberField } from '@snitt-ui/react/number-field';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { PhoneInput } from '@snitt-ui/react/phone-input';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { Swap } from '@snitt-ui/react/swap';
import { Switch } from '@snitt-ui/react/switch';
import { TableOfContents } from '@snitt-ui/react/table-of-contents';
import { Textarea } from '@snitt-ui/react/textarea';
import { TextMorph } from '@snitt-ui/react/text-morph';

const SHOP = {
  name: 'Nordlund & Co',
  email: 'help@nordlund.example',
  phone: '+46812345678',
  about: 'Outdoor clothes made for Swedish weather, with a shop on Drottninggatan in Stockholm.',
  currency: 'SEK',
  returnDays: 60,
  slip: 'Thank you for your order. You have 60 days to send anything back.',
};

const NOTIFICATIONS = [
  { id: 'orders', title: 'New orders', text: 'An email to the packing team for every order.', on: true },
  { id: 'stock', title: 'Low stock', text: 'A morning summary when a size is nearly gone.', on: true },
  { id: 'returns', title: 'Returns', text: 'An email when a customer registers a return.', on: false },
];

const SECTIONS = [
  { id: 'settings-shop', title: 'Shop details' },
  { id: 'settings-orders', title: 'Orders' },
  { id: 'settings-notifications', title: 'Notifications' },
  { id: 'settings-danger', title: 'Danger zone' },
];

/** Stands in for your own request. */
const save = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

type Shop = typeof SHOP;

function Section({ id, title, text, children }: { id: string; title: string; text: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-4">
      <div className="grid gap-1">
        <h2 id={id} className="scroll-mt-8 rounded-sm text-lg font-semibold tracking-tight sn-focus">
          {title}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{text}</p>
      </div>
      {children}
    </section>
  );
}

/** A switch that saves by itself and says so in its own row. */
function NotificationRow({ id, title, text, on }: (typeof NOTIFICATIONS)[number]) {
  const [checked, setChecked] = useState(on);
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const flip = async (next: boolean): Promise<void> => {
    clearTimeout(timer.current);
    setChecked(next);
    setState('saving');
    await save();
    setState('saved');
    timer.current = setTimeout(() => setState('idle'), 2400);
  };

  return (
    <Item>
      <ItemContent>
        <ItemTitle id={`${id}-title`}>{title}</ItemTitle>
        <ItemDescription id={`${id}-text`}>{text}</ItemDescription>
      </ItemContent>
      <ItemActions className="gap-3">
        <span
          className={`flex items-center gap-1.5 text-xs text-muted-foreground transition-opacity duration-200 ${state === 'saved' ? '' : 'opacity-0'}`}
        >
          <StatusIcon status={state === 'saved' ? 'success' : 'idle'} className="size-3.5" />
          <span role="status">{state === 'saved' ? 'Saved' : ''}</span>
        </span>
        <Switch
          checked={checked}
          pending={state === 'saving'}
          onCheckedChange={(next) => void flip(next)}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-text`}
        />
      </ItemActions>
    </Item>
  );
}

function DangerZone({ paused, onPausedChange }: { paused: boolean; onPausedChange: (paused: boolean) => void }) {
  const [testOrders, setTestOrders] = useState(14);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pauseRow = useRef<HTMLDivElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Swaps the button in the first row, and takes focus along if it was there. */
  const setPaused = (next: boolean): void => {
    const held = pauseRow.current?.contains(document.activeElement);
    flushSync(() => onPausedChange(next));
    if (held) pauseRow.current?.querySelector('button')?.focus();
  };

  return (
    <Section id="settings-danger" title="Danger zone" text="These change what customers see, or cannot be undone. Hold a button to confirm.">
      <ItemGroup>
        <Item className="py-4">
          <ItemContent className="basis-60">
            <ItemTitle>{paused ? 'The shop is paused' : 'Pause the shop'}</ItemTitle>
            <ItemDescription className="line-clamp-none">
              {paused ? 'Customers can look around but cannot order.' : 'Customers can look around but not order. Open orders are still packed.'}
            </ItemDescription>
          </ItemContent>
          <ItemActions ref={pauseRow} className="ms-0 sm:ms-auto">
            {paused ? (
              <Button variant="outline" onClick={() => setPaused(false)}>
                Open the shop
              </Button>
            ) : (
              <HoldButton
                doneLabel="Shop paused"
                againLabel="Press again"
                resetAfter={null}
                // The tick gets its moment before the row changes its button.
                onConfirm={() => (timer.current = setTimeout(() => setPaused(true), 1100))}
              >
                Hold to pause
              </HoldButton>
            )}
          </ItemActions>
        </Item>
        <Item className="py-4">
          <ItemContent className="basis-60">
            <ItemTitle>Delete test orders</ItemTitle>
            <ItemDescription className="line-clamp-none">
              <span dir="auto">
                <NumberTicker value={testOrders} /> test orders from setting up the shop. Real orders stay.
              </span>
            </ItemDescription>
          </ItemContent>
          <ItemActions className="ms-0 sm:ms-auto">
            <HoldButton doneLabel="Deleted" againLabel="Press again" resetAfter={null} onConfirm={() => setTestOrders(0)}>
              Hold to delete
            </HoldButton>
          </ItemActions>
        </Item>
      </ItemGroup>
    </Section>
  );
}

export default function Settings() {
  const [saved, setSaved] = useState<Shop>(SHOP);
  const [draft, setDraft] = useState<Shop>(SHOP);
  const [phase, setPhase] = useState<'editing' | 'saving' | 'saved'>('editing');
  const [sent, setSent] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const changed = (Object.keys(draft) as (keyof Shop)[]).filter((key) => draft[key] !== saved[key]).length;
  const done = phase === 'saved' && changed === 0;
  const busy = phase === 'saving' || done;
  // The bar stays a moment after saving, to say that it did.
  const count = changed || (busy ? sent : 0);

  // The browser asks before the page is left with work that is not saved.
  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);

  const set = <Key extends keyof Shop>(key: Key, value: Shop[Key]): void => {
    clearTimeout(timer.current);
    setPhase((current) => (current === 'saved' ? 'editing' : current));
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const submit = async (): Promise<void> => {
    if (!changed) return;
    const next = draft;
    setSent(changed);
    setPhase('saving');
    await save();
    setSaved(next);
    setPhase('saved');
    timer.current = setTimeout(() => setPhase('editing'), 1400);
  };

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto grid w-full max-w-5xl content-start gap-x-12 gap-y-10 px-4 py-8 sm:px-6 md:grid-cols-[11rem_minmax(0,1fr)] md:py-14">
        <header className="grid gap-1.5 md:col-start-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Shop settings</h1>
            <Badge variant="soft" tone={paused ? 'warning' : 'success'}>
              <TextMorph>{paused ? 'Paused' : 'Open'}</TextMorph>
            </Badge>
          </div>
          <p className="text-pretty text-muted-foreground">Nordlund & Co on Drottninggatan, Stockholm.</p>
        </header>

        <div className="hidden md:col-start-1 md:row-start-2 md:block">
          <TableOfContents title="Settings" headings={SECTIONS} className="sticky top-8" />
        </div>

        <div className="grid min-w-0 content-start gap-12 md:col-start-2 md:row-start-2">
          <Form id="settings-form" onFormSubmit={submit} className="grid gap-12">
            <Section id="settings-shop" title="Shop details" text="Customers see these on receipts and parcels.">
              <FieldGroup className="rounded-2xl bg-card p-5 sm:p-6">
                <Field name="name">
                  <FieldLabel>Shop name</FieldLabel>
                  <Input required value={draft.name} onValueChange={(value) => set('name', value)} />
                  <FieldError match="valueMissing">Write the name customers know you by.</FieldError>
                </Field>
                <div className="grid items-start gap-5 @md/fields:grid-cols-2">
                  <Field name="email">
                    <FieldLabel>Support email</FieldLabel>
                    <Input type="email" required value={draft.email} onValueChange={(value) => set('email', value)} />
                    <FieldError match="valueMissing">Write where customers can reach you.</FieldError>
                    <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
                  </Field>
                  <Field name="phone">
                    <FieldLabel>Phone</FieldLabel>
                    <PhoneInput
                      defaultCountry="SE"
                      preferredCountries={['SE', 'NO', 'DK', 'FI']}
                      value={draft.phone}
                      onValueChange={(value) => set('phone', value)}
                    />
                  </Field>
                </div>
                <Field name="about">
                  <FieldLabel>About the shop</FieldLabel>
                  <Textarea minRows={2} maxLength={160} counter value={draft.about} onValueChange={(value) => set('about', value)} />
                </Field>
              </FieldGroup>
            </Section>

            <Section id="settings-orders" title="Orders" text="How an order is priced, packed and sent back.">
              <FieldGroup className="rounded-2xl bg-card p-5 sm:p-6">
                <div className="grid items-start gap-5 @md/fields:grid-cols-2">
                  <Field name="currency">
                    <FieldLabel>Currency</FieldLabel>
                    <NativeSelect value={draft.currency} onChange={(event) => set('currency', event.target.value)}>
                      <NativeSelectOption value="SEK">Swedish krona (SEK)</NativeSelectOption>
                      <NativeSelectOption value="NOK">Norwegian krone (NOK)</NativeSelectOption>
                      <NativeSelectOption value="DKK">Danish krone (DKK)</NativeSelectOption>
                      <NativeSelectOption value="EUR">Euro (EUR)</NativeSelectOption>
                    </NativeSelect>
                  </Field>
                  <Field name="returnDays">
                    <FieldLabel>Days to return</FieldLabel>
                    <NumberField min={14} max={365} value={draft.returnDays} onValueChange={(value) => set('returnDays', value ?? saved.returnDays)} />
                    <FieldDescription>At least 14, as the law asks.</FieldDescription>
                  </Field>
                </div>
                <Field name="slip">
                  <FieldLabel>Note on the packing slip</FieldLabel>
                  <Textarea minRows={2} maxLength={200} counter value={draft.slip} onValueChange={(value) => set('slip', value)} />
                </Field>
              </FieldGroup>
            </Section>
          </Form>

          <Section id="settings-notifications" title="Notifications" text="These save as soon as you flip them.">
            <ItemGroup>
              {NOTIFICATIONS.map((notification) => (
                <NotificationRow key={notification.id} {...notification} />
              ))}
            </ItemGroup>
          </Section>

          <DangerZone paused={paused} onPausedChange={setPaused} />

          {/* Last in the column, so it stays at the bottom of the window all the way down. */}
          <ActionBar count={count} labels={{ bar: 'Unsaved changes', selected: { one: '{count} unsaved change', other: '{count} unsaved changes' } }}>
            <div
              data-piece=""
              className="inline-flex h-11 min-w-32 items-center gap-2 rounded-lg border border-transparent bg-foreground px-3.5 text-sm font-medium whitespace-nowrap text-background"
            >
              {/* A dot while there is something to save, which gives way to the spinner and then the tick. */}
              <span aria-hidden="true" className="grid size-4 place-items-center *:[grid-area:1/1]">
                <StatusIcon
                  status={done ? 'success' : phase === 'saving' ? 'pending' : 'idle'}
                  className={busy ? 'text-background' : 'text-transparent'}
                />
                <span
                  className={`size-2 rounded-full bg-background [transition:scale_var(--spring-pop),opacity_120ms] motion-reduce:scale-100 ${busy ? 'scale-90 opacity-0' : ''}`}
                />
              </span>
              <span role="status" dir="auto" className="flex">
                <Swap value={done ? 'saved' : phase === 'saving' ? 'saving' : 'unsaved'}>
                  {done ? (
                    'Saved'
                  ) : phase === 'saving' ? (
                    'Saving'
                  ) : (
                    <>
                      <NumberTicker value={count} />
                      &nbsp;unsaved
                    </>
                  )}
                </Swap>
              </span>
            </div>
            <ActionBarButton disabled={busy} focusableWhenDisabled className="aria-disabled:cursor-progress" onClick={() => setDraft(saved)}>
              Discard
            </ActionBarButton>
            <ActionBarButton
              type="submit"
              form="settings-form"
              disabled={busy}
              focusableWhenDisabled
              className="bg-primary text-primary-foreground hover:bg-primary-hover aria-disabled:cursor-progress"
            >
              Save changes
            </ActionBarButton>
          </ActionBar>
        </div>
      </div>
    </main>
  );
}
