'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ShoppingBagIcon, SlidersHorizontalIcon } from 'lucide-react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Badge, CountBadge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from '@snitt-ui/react/drawer';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { numberFormat } from '@snitt-ui/react/lib/intl';
import { mergeRefs } from '@snitt-ui/react/lib/refs';
import { Link } from '@snitt-ui/react/link';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@snitt-ui/react/popover';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';
import { Tag, TagGroup } from '@snitt-ui/react/tag-group';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { CATEGORIES, colourOf, matches, NO_FILTERS, ONE_SIZE, PRICES, PRODUCTS, type Filters, type Product } from './data.ts';
import { FilterControls } from './filters.tsx';
import { ProductCard } from './product-card.tsx';

const SEK = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } as const;
/** Fills whole rows with two columns and with three. */
const PAGE = 12;

const SORTS = [
  { value: 'new', label: 'Newest first' },
  { value: 'low', label: 'Price, low to high' },
  { value: 'high', label: 'Price, high to low' },
  { value: 'name', label: 'Name' },
];

/** Stands in for your own request for the next page. */
const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 600));

interface Line {
  key: string;
  name: string;
  quantity: number;
  price: number;
}

export default function Catalog() {
  const locale = useLocale();
  const money = (value: number): string => numberFormat(locale, SEK).format(value);
  const results = useId();
  const [category, setCategory] = useState('all');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState('new');
  const [limit, setLimit] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<Line[]>([]);
  const list = useListMotion<HTMLUListElement>();
  const grid = useRef<HTMLUListElement | null>(null);
  // One ref for life: a new one on every render would forget where each product was.
  const gridRefs = useMemo(() => mergeRefs(grid, list), [list]);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => prepareAnnouncer(), []);

  const found = PRODUCTS.filter((product) => matches(product, category, filters)).sort((a, b) => {
    if (sort === 'low') return a.price - b.price;
    if (sort === 'high') return b.price - a.price;
    if (sort === 'name') return a.name.localeCompare(b.name, 'sv');
    return 0;
  });
  const visible = found.slice(0, limit);
  const inCart = cart.reduce((sum, line) => sum + line.quantity, 0);
  const priced = filters.price[0] !== PRICES[0] || filters.price[1] !== PRICES[1];

  const tags = [
    ...(priced ? [{ value: 'price', label: `${money(filters.price[0])} to ${money(filters.price[1])}` }] : []),
    ...filters.colours.map((id) => ({ value: `colour:${id}`, label: colourOf(id).name })),
    ...filters.sizes.map((size) => ({ value: `size:${size}`, label: `Size ${size}` })),
  ];

  const say = (nextCategory: string, next: Filters): void => {
    const count = PRODUCTS.filter((product) => matches(product, nextCategory, next)).length;
    announce(count === 1 ? '1 product found' : `${count} products found`);
  };

  const change = (next: Filters): void => {
    setFilters(next);
    say(category, next);
  };

  const drop = (value: string): void => {
    const [kind, id] = value.split(':');
    // The last tag takes its whole row with it, so focus moves to the results.
    const last = tags.length === 1;
    const next: Filters = {
      price: kind === 'price' ? PRICES : filters.price,
      colours: kind === 'colour' ? filters.colours.filter((entry) => entry !== id) : filters.colours,
      sizes: kind === 'size' ? filters.sizes.filter((entry) => entry !== id) : filters.sizes,
    };
    flushSync(() => change(next));
    if (last) heading.current?.focus();
  };

  const clear = (): void => {
    // The button that was pressed goes away, so focus moves to the results.
    flushSync(() => change(NO_FILTERS));
    heading.current?.focus();
  };

  const more = async (): Promise<void> => {
    setLoading(true);
    await wait();
    const first = visible.length;
    flushSync(() => {
      setLoading(false);
      setLimit((now) => now + PAGE);
    });
    // The button may be gone now: continue at the first new product.
    grid.current?.querySelectorAll<HTMLElement>(':scope > li:not([data-ghost])')[first]?.querySelector('button')?.focus();
  };

  const add = (product: Product, colour: string, size: string): void => {
    const detail = size === ONE_SIZE ? colourOf(colour).name : `${colourOf(colour).name}, size ${size}`;
    const key = `${product.id}-${colour}-${size}`;
    setCart((lines) =>
      lines.some((line) => line.key === key)
        ? lines.map((line) => (line.key === key ? { ...line, quantity: line.quantity + 1 } : line))
        : [...lines, { key, name: `${product.name}, ${detail}`, quantity: 1, price: product.price }],
    );
    toast.success('Added to your cart', { description: `${product.name}, ${detail}` });
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="#shop" variant="standalone" className="text-base font-semibold tracking-tight">
          Nordlund & Co
        </Link>
        <Popover>
          <CountBadge count={inCart} label={`${inCart} in your cart`}>
            <PopoverTrigger render={<Button variant="secondary" size="icon" aria-label="Your cart" />}>
              <ShoppingBagIcon aria-hidden="true" />
            </PopoverTrigger>
          </CountBadge>
          <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
            <PopoverHeader>
              <PopoverTitle>Your cart</PopoverTitle>
            </PopoverHeader>
            {cart.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing here yet. Press Add on a product.</p>
            ) : (
              <ul className="grid gap-2 text-sm">
                {cart.map((line) => (
                  <li key={line.key} className="flex justify-between gap-3">
                    <span className="min-w-0 wrap-anywhere">
                      {line.quantity} × {line.name}
                    </span>
                    <span className="tabular-nums">{money(line.quantity * line.price)}</span>
                  </li>
                ))}
              </ul>
            )}
          </PopoverContent>
        </Popover>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Winter clothes</h1>
        {/* Never cut a name short: on the narrowest phones the row scrolls instead. */}
        <div className="mt-5 -mx-4 overflow-x-auto px-4 py-1 sm:-mx-1 sm:px-1">
          <SegmentedControl
            aria-label="Category"
            className="w-full min-w-max sm:w-fit"
            value={category}
            onValueChange={(next) => {
              setCategory(String(next));
              setLimit(PAGE);
              say(String(next), filters);
            }}
          >
            {CATEGORIES.map((entry) => (
              <SegmentedControlItem key={entry.id} value={entry.id} className="px-0.5 sm:px-3.5">
                {entry.name}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside aria-label="Filters" className="hidden rounded-2xl bg-card p-5 lg:sticky lg:top-4 lg:block">
            <FilterControls filters={filters} onChange={change} />
          </aside>

          <section aria-labelledby={results} className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 ref={heading} id={results} tabIndex={-1} className="sn-focus rounded-sm text-base font-semibold">
                <NumberTicker value={found.length} /> {found.length === 1 ? 'product' : 'products'}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <Drawer>
                  <DrawerTrigger render={<Button variant="outline" className="lg:hidden" />}>
                    <SlidersHorizontalIcon aria-hidden="true" />
                    Filters
                    {tags.length ? <Badge tone="primary">{tags.length}</Badge> : null}
                  </DrawerTrigger>
                  <DrawerContent>
                    <DrawerHeader>
                      <DrawerTitle>Filters</DrawerTitle>
                    </DrawerHeader>
                    <DrawerBody>
                      <FilterControls filters={filters} onChange={change} />
                    </DrawerBody>
                    <DrawerFooter>
                      <Button variant="secondary" disabled={!tags.length} focusableWhenDisabled onClick={() => change(NO_FILTERS)}>
                        Clear
                      </Button>
                      <DrawerClose render={<Button />}>
                        {found.length === 1 ? 'Show 1 product' : `Show ${found.length} products`}
                      </DrawerClose>
                    </DrawerFooter>
                  </DrawerContent>
                </Drawer>
                <Select items={SORTS} value={sort} onValueChange={(next) => setSort(String(next))}>
                  <SelectTrigger aria-label="Sort by" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORTS.map((entry) => (
                      <SelectItem key={entry.value} value={entry.value}>
                        {entry.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <AutoHeight>
              {tags.length ? (
                <div className="flex flex-wrap items-center gap-2 pt-3">
                  <TagGroup aria-label="Active filters" onRemove={drop}>
                    {tags.map((tag) => (
                      <Tag key={tag.value} value={tag.value}>
                        {tag.label}
                      </Tag>
                    ))}
                  </TagGroup>
                  <Button variant="link" size="sm" className="px-1" onClick={clear}>
                    Clear all
                  </Button>
                </div>
              ) : null}
            </AutoHeight>

            <ul
              ref={gridRefs}
              aria-labelledby={results}
              className="relative mt-4 grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3"
            >
              {visible.map((product) => {
                const colour = product.colours.find((id) => filters.colours.includes(id)) ?? product.colours[0]!;
                return (
                  <li key={product.id} className="min-w-0">
                    <ProductCard product={product} colour={colour} price={money(product.price)} onAdd={add} />
                  </li>
                );
              })}
            </ul>

            {found.length === 0 ? (
              <Empty className="w-full rounded-2xl bg-card py-16">
                <EmptyMedia>
                  <EmptyArt name="search" />
                </EmptyMedia>
                <EmptyTitle render={<h3 />}>Nothing matches</EmptyTitle>
                <EmptyDescription>Try a wider price range or fewer colours and sizes.</EmptyDescription>
                <EmptyActions>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCategory('all');
                      clear();
                    }}
                  >
                    Show everything
                  </Button>
                </EmptyActions>
              </Empty>
            ) : null}

            {found.length > visible.length ? (
              <div className="mt-8 grid justify-items-center gap-2">
                <Button variant="secondary" loading={loading} onClick={() => void more()}>
                  Show more
                </Button>
                <p className="text-sm text-muted-foreground">
                  {visible.length} of {found.length}
                </p>
              </div>
            ) : null}
          </section>
        </div>
      </main>
      {/* Two on a page never draw twice, so the block can bring its own. */}
      <Toaster />
    </div>
  );
}
