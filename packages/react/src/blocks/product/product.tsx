'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ShoppingBagIcon } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { CountBadge } from '@snitt-ui/react/badge';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@snitt-ui/react/breadcrumb';
import { Button } from '@snitt-ui/react/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogBody } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { dateFormat, numberFormat } from '@snitt-ui/react/lib/intl';
import { Lightbox, LightboxContent, LightboxGallery, LightboxTrigger } from '@snitt-ui/react/lightbox';
import { Link } from '@snitt-ui/react/link';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@snitt-ui/react/popover';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { Swap } from '@snitt-ui/react/swap';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { COLOURS, photo, VIEWS } from './photos.ts';

const NAME = 'Fjäll shell jacket';
const PRICE = 2799;
const SEK = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } as const;
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

/** How many are on the shelf, by colour and then size. */
const STOCK: Record<string, number[]> = {
  moss: [6, 9, 14, 3, 0],
  rust: [0, 5, 8, 7, 2],
  night: [4, 11, 2, 9, 6],
  sand: [3, 0, 5, 1, 4],
};

const CHEST = [
  ['XS', '84 to 89'],
  ['S', '90 to 95'],
  ['M', '96 to 101'],
  ['L', '102 to 108'],
  ['XL', '109 to 116'],
];

interface Line {
  colour: string;
  size: string;
  quantity: number;
}

const keyOf = (line: { colour: string; size: string }): string => `${line.colour}-${line.size}`;
const colourOf = (id: string) => COLOURS.find((colour) => colour.id === id)!;
const stockOf = (colour: string, size: string): number => STOCK[colour]?.[SIZES.indexOf(size)] ?? 0;

/** Stands in for your own requests. */
const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 600));

/** Two working days from today: weekends do not count. */
function arrival(from: Date): Date {
  const day = new Date(from);
  for (let left = 2; left > 0; ) {
    day.setDate(day.getDate() + 1);
    if (day.getDay() % 6 !== 0) left -= 1;
  }
  return day;
}

export default function ProductPage() {
  const locale = useLocale();
  const money = (value: number): string => numberFormat(locale, SEK).format(value);
  const sizeLabel = useId();
  const colourLabel = useId();
  const sizes = useRef<HTMLDivElement>(null);
  const [colour, setColour] = useState('moss');
  /** The colour that is on its way out, so the new one can be drawn over it. */
  const [before, setBefore] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [cart, setCart] = useState<Line[]>([]);
  const [last, setLast] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [waiting, setWaiting] = useState<string[]>([]);
  const [postcode, setPostcode] = useState<{ code: string; on: string } | null>(null);
  const [postErrors, setPostErrors] = useState<FormErrors>({});

  useEffect(() => prepareAnnouncer(), []);

  const selected = colourOf(colour);
  const stock = size ? stockOf(colour, size) : null;
  const inCart = size ? (cart.find((line) => keyOf(line) === keyOf({ colour, size }))?.quantity ?? 0) : 0;
  const soldOut = stock === 0;
  const full = stock !== null && stock > 0 && inCart >= stock;
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const added = cart.find((line) => keyOf(line) === last);

  const pickColour = (next: string): void => {
    setBefore(colour);
    setColour(next);
  };

  const add = async (): Promise<void> => {
    if (!size) {
      setSizeError(true);
      sizes.current?.querySelector<HTMLElement>('button')?.focus();
      announce('Choose a size first.');
      return;
    }
    const wanted = { colour, size };
    setAdding(true);
    await wait();
    setAdding(false);
    setCart((lines) =>
      lines.some((line) => keyOf(line) === keyOf(wanted))
        ? lines.map((line) => (keyOf(line) === keyOf(wanted) ? { ...line, quantity: line.quantity + 1 } : line))
        : [...lines, { ...wanted, quantity: 1 }],
    );
    setLast(keyOf(wanted));
    announce(`${NAME}, ${colourOf(wanted.colour).name}, size ${wanted.size}, added to your cart.`);
  };

  const remove = (key: string): void => {
    setCart((lines) => lines.filter((line) => keyOf(line) !== key));
    announce('Removed from your cart.');
  };

  const notify = (values: Record<string, unknown>): void => {
    setWaiting((all) => [...all, keyOf({ colour, size: size! })]);
    toast.success('We will write to you', { description: `As soon as size ${size} is back, at ${String(values.email)}.` });
  };

  const check = (values: Record<string, unknown>): void => {
    const code = String(values.postcode).replace(/\s/g, '');
    if (!/^\d{5}$/.test(code)) {
      setPostErrors({ postcode: 'Write five digits, such as 831 45.' });
      return;
    }
    setPostErrors({});
    const on = dateFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(arrival(new Date()));
    setPostcode({ code: `${code.slice(0, 3)} ${code.slice(3)}`, on });
    announce(`Arrives ${on}.`);
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="#shop" variant="standalone" className="text-base font-semibold tracking-tight">
          Nordlund & Co
        </Link>
        <Popover>
          <CountBadge count={count} label={`${count} in your cart`}>
            <PopoverTrigger render={<Button variant="secondary" size="icon" aria-label="Your cart" />}>
              <ShoppingBagIcon aria-hidden="true" />
            </PopoverTrigger>
          </CountBadge>
          <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
            <PopoverHeader>
              <PopoverTitle>Your cart</PopoverTitle>
            </PopoverHeader>
            <AutoHeight>
              {cart.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing here yet. Choose a size and add the jacket.</p>
              ) : (
                <ul className="grid gap-3 text-sm">
                  {cart.map((line) => (
                    <li key={keyOf(line)} className="flex items-center gap-3">
                      <img alt="" src={photo('front', colourOf(line.colour).paint)} className="size-12 rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">
                          {colourOf(line.colour).name}, {line.size}
                        </span>
                        <span className="block text-muted-foreground tabular-nums">
                          {line.quantity} × {money(PRICE)}
                        </span>
                      </span>
                      <Button variant="ghost" size="sm" aria-label={`Remove ${colourOf(line.colour).name} ${line.size}`} onClick={() => remove(keyOf(line))}>
                        Remove
                      </Button>
                    </li>
                  ))}
                  <li className="flex justify-between gap-3 pt-1 font-semibold">
                    <span>Total</span>
                    <NumberTicker value={count * PRICE} format={SEK} />
                  </li>
                </ul>
              )}
            </AutoHeight>
          </PopoverContent>
        </Popover>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <Breadcrumb className="mb-4">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#shop">Shop</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#jackets">Jackets</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{NAME}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12">
          <div className="min-w-0 md:sticky md:top-4">
            <Lightbox>
              <LightboxGallery className="mx-auto max-w-xl md:max-w-none">
                {VIEWS.map((view, index) => (
                  <LightboxTrigger
                    key={view.id}
                    src={photo(view.id, selected.paint)}
                    width={1200}
                    height={1200}
                    alt={`${NAME} in ${selected.name.toLowerCase()}, ${view.alt}`}
                    caption={view.caption}
                    className={index === 0 ? 'col-span-3' : undefined}
                  >
                    <span data-slot="lightbox-thumbnail" className="relative block size-full">
                      {before ? <img alt="" src={photo(view.id, colourOf(before).paint)} className="absolute inset-0 size-full" /> : null}
                      {/* A new picture for a new colour, drawn over the old one from the side you read from. */}
                      <img
                        key={colour}
                        alt={`${NAME} in ${selected.name.toLowerCase()}, ${view.alt}`}
                        src={photo(view.id, selected.paint)}
                        draggable={false}
                        className={`relative size-full [clip-path:inset(0)] motion-reduce:transition-opacity ${
                          before
                            ? '[transition:clip-path_var(--spring-settle)] starting:[clip-path:inset(0_100%_0_0)] rtl:starting:[clip-path:inset(0_0_0_100%)] motion-reduce:starting:[clip-path:inset(0)] motion-reduce:starting:opacity-0'
                            : ''
                        }`}
                      />
                    </span>
                  </LightboxTrigger>
                ))}
              </LightboxGallery>
              <LightboxContent />
            </Lightbox>
          </div>

          <div className="grid min-w-0 gap-6">
            <div className="grid gap-2">
              <h1 className="text-3xl font-semibold tracking-tight text-balance">{NAME}</h1>
              <p className="text-2xl tabular-nums">{money(PRICE)}</p>
              <p className="max-w-prose text-muted-foreground text-pretty">
                Three layers, taped seams and a hood that fits over a helmet. Made for wet snow and long days on the ridge.
              </p>
            </div>

            <div className="grid gap-[var(--cut,2px)]">
              <div className="grid gap-5 rounded-t-2xl rounded-b-[var(--radius-cut)] bg-card p-5">
                <div className="grid gap-2">
                  <p id={colourLabel} className="flex gap-1.5 text-sm">
                    <span className="font-medium">Colour</span>
                    <Swap value={colour} className="text-muted-foreground">
                      {selected.name}
                    </Swap>
                  </p>
                  <SegmentedControl
                    aria-labelledby={colourLabel}
                    size="lg"
                    value={colour}
                    onValueChange={(next) => pickColour(next)}
                  >
                    {COLOURS.map((entry) => (
                      <SegmentedControlItem key={entry.id} value={entry.id} aria-label={entry.name} className="px-2.5">
                        <span aria-hidden="true" className="size-6 rounded-sm border border-transparent forced-color-adjust-none [transition:border-radius_var(--spring-press)] in-data-checked:rounded-xl motion-reduce:transition-none" style={{ backgroundColor: entry.paint }} />
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </div>

                <div className="grid gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <p id={sizeLabel} className="text-sm font-medium">
                      Size
                    </p>
                    <Dialog>
                      <DialogTrigger render={<Button variant="link" size="xs" className="px-0" />}>Size guide</DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Size guide</DialogTitle>
                          <DialogDescription>Measure around the widest part of your chest, over a base layer.</DialogDescription>
                        </DialogHeader>
                        <DialogBody>
                          <Table aria-label="Chest measurement by size">
                            <TableHeader>
                              <TableRow>
                                <TableHead>Size</TableHead>
                                <TableHead>Chest in cm</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {CHEST.map(([name, chest]) => (
                                <TableRow key={name}>
                                  <TableCell>{name}</TableCell>
                                  <TableCell>{chest}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </DialogBody>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <SegmentedControl
                    ref={sizes}
                    aria-labelledby={sizeLabel}
                    size="lg"
                    className="w-full"
                    value={size || null}
                    onValueChange={(next) => {
                      setSize(next);
                      setSizeError(false);
                    }}
                  >
                    {SIZES.map((entry) => {
                      const none = stockOf(colour, entry) === 0;
                      return (
                        <SegmentedControlItem
                          key={entry}
                          value={entry}
                          aria-label={none ? `${entry}, sold out` : undefined}
                          className={`flex-1 px-1 ${none ? 'line-through' : ''}`}
                        >
                          {entry}
                        </SegmentedControlItem>
                      );
                    })}
                  </SegmentedControl>
                  <AutoHeight>
                    <p className={`flex min-h-5 items-center gap-1.5 text-sm ${sizeError ? 'text-destructive-ink' : 'text-muted-foreground'}`}>
                      {sizeError ? (
                        'Choose a size first.'
                      ) : stock === null ? (
                        'Struck through sizes are sold out in this colour.'
                      ) : (
                        <>
                          <StatusIcon status={soldOut ? 'error' : stock <= 3 ? 'warning' : 'success'} />
                          <span>
                            {soldOut ? (
                              `Sold out in ${size}`
                            ) : stock <= 3 ? (
                              <>
                                Only <NumberTicker value={stock} /> left
                              </>
                            ) : (
                              'In stock, ships today if you order before noon'
                            )}
                          </span>
                        </>
                      )}
                    </p>
                  </AutoHeight>
                </div>
              </div>

              <div className="rounded-[var(--radius-cut)] bg-card p-5">
                <AutoHeight>
                  {soldOut ? (
                    waiting.includes(keyOf({ colour, size: size! })) ? (
                      <p className="flex items-center gap-2 py-2.5 text-sm">
                        <StatusIcon status="success" />
                        We will write when it is back.
                      </p>
                    ) : (
                      <Form key={keyOf({ colour, size: size! })} onFormSubmit={notify}>
                        <Field name="email">
                          <FieldLabel>Email me when size {size} is back</FieldLabel>
                          <div className="flex flex-wrap gap-2">
                            <Input type="email" required autoComplete="email" className="min-w-0 flex-1 basis-40" />
                            <FormSubmit>Tell me</FormSubmit>
                          </div>
                          <FieldError match="valueMissing">Write your email address.</FieldError>
                          <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
                        </Field>
                      </Form>
                    )
                  ) : (
                    <Button size="lg" className="w-full" loading={adding} disabled={full} focusableWhenDisabled onClick={() => void add()}>
                      <TextMorph>{full ? 'All we have is in your cart' : inCart ? 'Add one more' : 'Add to cart'}</TextMorph>
                    </Button>
                  )}
                </AutoHeight>
                <AutoHeight>
                  {added ? (
                    <div className="pt-[var(--cut,2px)]">
                      <div className="mt-3 flex items-center gap-3 rounded-xl bg-block p-3 text-sm [transition:translate_var(--spring-loose),opacity_160ms] motion-reduce:transition-opacity starting:-translate-y-3 starting:opacity-0">
                        <img alt="" src={photo('front', colourOf(added.colour).paint)} className="size-14 rounded-lg" />
                        <p className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 font-medium">
                            <StatusIcon status="success" />
                            In your cart
                          </span>
                          <span className="block text-muted-foreground">
                            {colourOf(added.colour).name}, size {added.size}, quantity <NumberTicker value={added.quantity} />
                          </span>
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove ${colourOf(added.colour).name} ${added.size} from your cart`}
                          onClick={() => {
                            flushSync(() => remove(keyOf(added)));
                            sizes.current?.querySelector<HTMLElement>('[data-checked]')?.focus();
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </AutoHeight>
              </div>

              <div className="rounded-t-[var(--radius-cut)] rounded-b-2xl bg-card p-5">
                <Form errors={postErrors} onFormSubmit={check}>
                  <Field name="postcode">
                    <FieldLabel>When will it arrive?</FieldLabel>
                    <div className="flex gap-2">
                      <Input inputMode="numeric" autoComplete="postal-code" placeholder="Postcode" className="min-w-0 flex-1" />
                      <FormSubmit variant="outline">Check</FormSubmit>
                    </div>
                    <FieldError />
                  </Field>
                </Form>
                <AutoHeight>
                  {postcode ? (
                    <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                      <dt>
                        <span className="font-medium">
                          <Swap value={postcode.code}>{postcode.on}</Swap>
                        </span>
                        <span className="block text-muted-foreground">PostNord to {postcode.code}</span>
                      </dt>
                      <dd className="text-end">Free</dd>
                      <dt className="pt-2 text-muted-foreground">Or collect in our Östersund shop from tomorrow</dt>
                      <dd className="pt-2 text-end">Free</dd>
                    </dl>
                  ) : null}
                </AutoHeight>
              </div>
            </div>

            <Accordion headingLevel={2} className="rounded-2xl">
              <AccordionItem value="material">
                <AccordionTrigger>Material and care</AccordionTrigger>
                <AccordionContent>
                  Recycled polyester face with a waterproof membrane. Wash at 30 degrees with a cleaner for shell fabrics, then tumble dry
                  warm to bring the water repellency back.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="fit">
                <AccordionTrigger>Fit</AccordionTrigger>
                <AccordionContent>Room for a fleece underneath. Take your usual size. The back is longer than the front.</AccordionContent>
              </AccordionItem>
              <AccordionItem value="returns">
                <AccordionTrigger>Delivery and returns</AccordionTrigger>
                <AccordionContent>Free delivery in Sweden. Return it within 30 days with the label in the parcel.</AccordionContent>
              </AccordionItem>
              <AccordionItem value="repairs">
                <AccordionTrigger>Repairs</AccordionTrigger>
                <AccordionContent>We patch and reseal shell jackets in our shop in Östersund, whatever their age.</AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </main>
      {/* Two on a page never draw twice, so the block can bring its own. */}
      <Toaster />
    </div>
  );
}
