/**
 * Two years of made-up trading for Nordlund & Co. Every figure is worked out
 * from the date, so the server and the browser always agree. Swap `reportFor`
 * for your own query.
 */
import { addDays, daysBetween, type DateRange } from '@snitt-ui/react/lib/dates';

/** The last day with complete figures. */
export const LAST_DAY = '2026-06-09';
export const FIRST_DAY = '2025-06-01';
const START = '2024-01-01';

export type Comparison = 'previous' | 'year' | 'none';

export const channels = ['Online shop', 'Östersund shop', 'Göteborg shop', 'Wholesale'] as const;
export const reasons = ['Too small', 'Too large', 'Not as pictured', 'Faulty', 'Changed their mind'] as const;

const products = [
  { name: 'Fjäll shell jacket', price: 3495, share: 0.2, warm: -0.35, back: 0.09 },
  { name: 'Sten hiking boots', price: 2190, share: 0.17, warm: 0.45, back: 0.12 },
  { name: 'Myr rain trousers', price: 1795, share: 0.13, warm: 0.2, back: 0.07 },
  { name: 'Lin wool base layer', price: 649, share: 0.2, warm: -0.4, back: 0.05 },
  { name: 'Vind fleece', price: 899, share: 0.14, warm: -0.2, back: 0.08 },
  { name: 'Ull socks', price: 149, share: 0.16, warm: -0.1, back: 0.02 },
];

/** A number from 0 to 1 that only depends on what it is given. */
function chance(day: number, salt: number): number {
  let hash = Math.imul(day + 1, 0x27d4eb2d) ^ Math.imul(salt + 1, 0x165667b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 13), 0x297a2d39);
  return ((hash ^ (hash >>> 16)) >>> 0) / 0xffffffff;
}

const busy = [0.92, 0.85, 0.9, 0.95, 1.05, 1.1, 0.88, 0.98, 1.18, 1.25, 1.35, 1.6];
const week = [1.32, 0.86, 0.82, 0.88, 0.94, 1.08, 1.3];

interface Day {
  sales: number;
  orders: number;
  returns: number;
  channels: number[];
  reasons: number[];
  products: { sold: number; back: number }[];
}

function dayOf(date: string): Day {
  const at = daysBetween(START, date);
  const month = Number(date.slice(5, 7)) - 1;
  const summer = Math.sin(((month - 2) / 12) * Math.PI * 2);
  const grown = 1 + (at / 365) * 0.16;
  // Each month runs into the next, so the year has no steps in it.
  const through = (Number(date.slice(8, 10)) - 1) / 31;
  const season = busy[month]! * (1 - through) + busy[(month + 1) % 12]! * through;
  const orders = Math.round(34 * season * week[(at + 1) % 7]! * grown * (0.8 + 0.4 * chance(at, 1)));
  const weights = [0.5 + (at / 900) * 0.12, 0.24, 0.18, 0.07].map((share, index) => share * (0.75 + 0.5 * chance(at, 10 + index)));
  const sum = weights.reduce((total, weight) => total + weight, 0);
  const sales = Math.round(orders * (1180 + 260 * chance(at, 2) - 90 * summer));
  const returns = Math.round(orders * (0.05 + 0.05 * chance(at, 3)));
  const why = [0.34, 0.22, 0.17, 0.09, 0.18].map((share, index) => share * (0.3 + 1.4 * chance(at, 20 + index)));
  const whyTotal = why.reduce((total, weight) => total + weight, 0);
  return {
    sales,
    orders,
    returns,
    channels: weights.map((weight) => Math.round((sales * weight) / sum)),
    reasons: why.map((weight) => (returns * weight) / whyTotal),
    products: products.map((product, index) => {
      const sold = orders * 1.5 * product.share * Math.max(0.2, 1 + product.warm * summer) * (0.6 + 0.8 * chance(at, 30 + index));
      return { sold, back: sold * product.back * (0.5 + chance(at, 40 + index)) };
    }),
  };
}

export interface Totals {
  sales: number;
  orders: number;
  average: number;
  returnRate: number;
}

function total(days: Day[]): Totals {
  const sales = days.reduce((sum, day) => sum + day.sales, 0);
  const orders = days.reduce((sum, day) => sum + day.orders, 0);
  const returns = days.reduce((sum, day) => sum + day.returns, 0);
  return { sales, orders, average: orders ? Math.round(sales / orders) : 0, returnRate: orders ? returns / orders : 0 };
}

export interface ProductRow {
  name: string;
  sold: number;
  sales: number;
  change: number | null;
  returned: number;
}

const sum = (days: Day[], pick: (day: Day) => number): number => days.reduce((all, day) => all + pick(day), 0);

export function reportFor({ start, end }: DateRange, comparison: Comparison) {
  const length = daysBetween(start, end) + 1;
  // A year is 52 weeks, so Mondays are compared with Mondays.
  const back = comparison === 'year' ? 364 : length;
  const dates = Array.from({ length }, (_, index) => addDays(start, index));
  const days = dates.map(dayOf);
  const before = comparison === 'none' ? [] : dates.map((date) => dayOf(addDays(date, -back)));

  // Long periods are drawn by the week, counted from the end. Only whole weeks, or the first would look like a slump.
  const size = length > 35 ? 7 : 1;
  const buckets = Array.from({ length: Math.floor(length / size) }, (_, index) => {
    const from = (length % size) + index * size;
    return { date: dates[from]!, now: total(days.slice(from, from + size)), then: before.length ? total(before.slice(from, from + size)) : null };
  });

  // Each product's part of the takings, so that the table adds up to the figure at the top.
  const counted = (list: Day[], takings: number): number[] => {
    const rough = products.map((_, index) => sum(list, (day) => day.products[index]!.sold));
    const worth = rough.reduce((all, count, index) => all + count * products[index]!.price, 0);
    return rough.map((count) => (worth ? Math.round((count * takings) / worth) : 0));
  };
  const now = total(days);
  const then = before.length ? total(before) : null;
  const soldNow = counted(days, now.sales);
  const soldThen = counted(before, then?.sales ?? 0);

  return {
    byWeek: size === 7,
    now,
    then,
    buckets,
    channels: channels.map((name, index) => ({
      name,
      now: sum(days, (day) => day.channels[index]!),
      then: sum(before, (day) => day.channels[index]!),
    })),
    reasons: reasons.map((name, index) => ({ name, value: Math.round(sum(days, (day) => day.reasons[index]!)) })),
    products: products.map((product, index): ProductRow => {
      const count = soldNow[index]!;
      const sales = count * product.price;
      const earlier = soldThen[index]! * product.price;
      const rough = sum(days, (day) => day.products[index]!.sold);
      return {
        name: product.name,
        sold: count,
        sales,
        change: earlier ? sales / earlier - 1 : null,
        returned: rough ? sum(days, (day) => day.products[index]!.back) / rough : 0,
      };
    }),
  };
}

export type Report = ReturnType<typeof reportFor>;
