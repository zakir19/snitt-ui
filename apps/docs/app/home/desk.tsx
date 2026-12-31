import { useReducer, useState, type ReactNode } from 'react';
import { Avatar } from '@snitt-ui/react/avatar';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { LocaleProvider } from '@snitt-ui/react/locale-provider';
import { NumberField } from '@snitt-ui/react/number-field';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { cn } from '@snitt-ui/react/lib/utils';
import { Garment } from '../../../../packages/react/src/blocks/catalog/garment.tsx';

/** One block, cut in three. Each part works, and they know about each other. */

const kronor: Intl.NumberFormatOptions = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 };
const PRICE = 2799;

interface Order {
  id: number;
  name: string;
  what: string;
}

interface State {
  waiting: Order[];
  /** Packed a moment ago, on its way out of the list. */
  packed: number | null;
  next: number;
  /** Sold from this page. */
  extra: number;
}

const START: State = {
  waiting: [
    { id: 1042, name: 'Maja Lindqvist', what: 'Shell jacket, wool socks' },
    { id: 1041, name: 'Aksel Berg', what: 'Trail boots' },
    { id: 1040, name: 'Noor Haddad', what: 'Day pack' },
    { id: 1039, name: 'Jonas Ek', what: 'Down vest' },
  ],
  packed: null,
  next: 1043,
  extra: 0,
};

type Action = { type: 'pack'; id: number } | { type: 'leave'; id: number } | { type: 'order'; count: number; size: string };

const BUYERS = ['Elin Sjöberg', 'Omar Nyström', 'Sara Holm', 'Lars Ahl'];

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'pack':
      return { ...state, packed: action.id };
    case 'leave':
      return { ...state, packed: state.packed === action.id ? null : state.packed, waiting: state.waiting.filter(({ id }) => id !== action.id) };
    case 'order': {
      const order = {
        id: state.next,
        name: BUYERS[state.next % BUYERS.length]!,
        what: `${action.count > 1 ? `${action.count} shell jackets` : 'Shell jacket'}, ${action.size}`,
      };
      return { ...state, next: state.next + 1, extra: state.extra + action.count * PRICE, waiting: [order, ...state.waiting].slice(0, 5) };
    }
  }
}

function Part({ name, className, children }: { name: string; className?: string; children: ReactNode }) {
  return (
    <section aria-label={name} className={cn('hm-part', className)}>
      {children}
    </section>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SALES = {
  week: { total: 126_900, change: 0.08, bars: [12, 9, 14, 11, 17, 22, 15] },
  month: { total: 542_300, change: 0.13, bars: [18, 21, 16, 24, 19, 14, 23] },
  year: { total: 6_184_000, change: 0.21, bars: [9, 12, 16, 15, 20, 23, 25] },
} as const;
type Period = keyof typeof SALES;

function Sales({ extra }: { extra: number }) {
  const [period, setPeriod] = useState<Period>('week');
  const { total, change, bars } = SALES[period];
  const values = bars.map((bar, index) => (period === 'week' && index === 2 ? bar + extra / 1400 : bar));
  const top = Math.max(...values, 26);
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <h2 className="text-sm text-muted-foreground">Sales</h2>
          <NumberTicker value={total + extra} format={kronor} className="text-3xl font-semibold tracking-tight" />
        </div>
        <SegmentedControl aria-label="Period" value={period} onValueChange={(value) => setPeriod(value as Period)}>
          <SegmentedControlItem value="week">Week</SegmentedControlItem>
          <SegmentedControlItem value="month">Month</SegmentedControlItem>
          <SegmentedControlItem value="year">Year</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div role="img" aria-label={`Average sales by weekday, this ${period}. Saturdays are strongest.`} className="mt-auto grid grid-cols-7 gap-0.5 pt-6">
        {values.map((value, index) => (
          <div key={DAYS[index]} className="grid gap-2 text-center text-xs text-muted-foreground">
            <span className="grid h-44 items-end overflow-clip rounded-sm">
              <span className={cn('hm-column h-full', value === Math.max(...values) ? 'bg-primary' : 'bg-primary/25')} style={{ translate: `0 ${(1 - value / top) * 100}%` }} />
            </span>
            {DAYS[index]}
          </div>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Badge tone="success" variant="soft">
          {`+${Math.round(change * 100)}%`}
        </Badge>
        on the {period} before
      </p>
    </>
  );
}

function Orders({ state, act }: { state: State; act: (action: Action) => void }) {
  const list = useListMotion<HTMLUListElement>();
  const pack = (id: number): void => {
    act({ type: 'pack', id });
    setTimeout(() => act({ type: 'leave', id }), 620);
  };
  return (
    <>
      <h2 className="flex items-baseline justify-between gap-4 font-semibold">
        Ready to pack
        <NumberTicker value={state.waiting.length} className="text-sm font-normal text-muted-foreground" />
      </h2>
      <ul ref={list} className="relative mt-4 grid content-start gap-0.5">
        {state.waiting.map(({ id, name, what }) => (
          <li key={id} className="hm-row flex items-center gap-3 bg-block px-3 py-2.5">
            <Avatar name={name} size="sm" />
            <span className="grid min-w-0 flex-1 text-sm leading-5">
              <span className="truncate font-medium">{name}</span>
              <span className="truncate text-muted-foreground">{what}</span>
            </span>
            <Button size="sm" variant={state.packed === id ? 'secondary' : 'outline'} data-pack={id} aria-label={`Pack order ${id}`} onClick={() => state.packed !== id && pack(id)}>
              <TextMorph>{state.packed === id ? 'Packed' : 'Pack'}</TextMorph>
            </Button>
          </li>
        ))}
      </ul>
      {state.waiting.length ? null : <p className="mt-2 text-sm text-muted-foreground">All packed. Place an order and it lands here.</p>}
    </>
  );
}

function Product({ act }: { act: (action: Action) => void }) {
  const [size, setSize] = useState('M');
  const [count, setCount] = useState(1);
  return (
    <>
      <div className="hm-garment">
        <Garment shape="shell" paint="var(--primary)" className="h-full w-full" />
      </div>
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-semibold">Fjäll shell jacket</h2>
        <NumberTicker value={PRICE * count} format={kronor} className="text-sm" />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Three layers, taped seams, one hood that stays put.</p>
      <div className="mt-auto grid gap-3 pt-5">
        <SegmentedControl aria-label="Size" value={size} onValueChange={(value) => setSize(value as string)} className="w-full">
          {['S', 'M', 'L', 'XL'].map((option) => (
            <SegmentedControlItem key={option} value={option} className="flex-1">
              {option}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Field>
          <FieldLabel className="sr-only">Quantity</FieldLabel>
          <NumberField value={count} onValueChange={(value) => setCount(value ?? 1)} min={1} max={9} />
        </Field>
        <Button size="lg" data-order="" onClick={() => act({ type: 'order', count, size })}>
          Place order
        </Button>
      </div>
    </>
  );
}

export function Desk() {
  const [state, act] = useReducer(reduce, START);
  return (
    <LocaleProvider locale="en-SE">
      <div className="hm-desk">
        <Part name="Sales" className="hm-part-sales">
          <Sales extra={state.extra} />
        </Part>
        <Part name="Orders" className="hm-part-orders">
          <Orders state={state} act={act} />
        </Part>
        <Part name="Product" className="hm-part-product">
          <Product act={act} />
        </Part>
      </div>
    </LocaleProvider>
  );
}
