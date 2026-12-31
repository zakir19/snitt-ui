/** Stands in for what your own shop would answer. Today is Wednesday 10 June 2026. */

export type Period = 'days' | 'weeks' | 'months';

/** One bar. `date` names it: a day, a week as its first and last day, or a month. */
export type Bar = {
  date: string;
  sales: number;
};

const isoDay = (time: number): string => new Date(time).toISOString().slice(0, 10);

const day = (from: number, step: number) => (sales: number, index: number): Bar => {
  const start = from + index * step * 86_400_000;
  // A week is not the day it starts on, so the chart is never led to think it is.
  return { date: step === 1 ? isoDay(start) : `${isoDay(start)}/${isoDay(start + (step - 1) * 86_400_000)}`, sales };
};

const days = [39400, 44600, 48200, 51300, 60100, 74800, 52700, 47100, 55900, 58400, 63700, 49800].map(day(Date.UTC(2026, 4, 30), 1));

const weeks = [231000, 248000, 262000, 255000, 291000, 318000, 304000, 339000, 327000, 356000, 368000, 412000].map(day(Date.UTC(2026, 2, 23), 7));

const months = [912000, 876000, 1184000, 1342000, 1718000, 2105000, 1026000, 981000, 1163000, 1297000, 1421000, 1544000].map(
  (sales, index): Bar => ({ date: isoDay(Date.UTC(2025, 6 + index, 1)).slice(0, 7), sales }),
);

const total = (rows: Bar[]): number => rows.reduce((sum, row) => sum + row.sales, 0);

export const periods = {
  days: { name: '12 days', rows: days, orders: 372, before: 571_000, against: 'the 12 days before' },
  weeks: { name: '12 weeks', rows: weeks, orders: 2164, before: 3_046_000, against: 'the 12 weeks before' },
  months: { name: '12 months', rows: months, orders: 9874, before: 14_208_000, against: 'the year before' },
} satisfies Record<Period, { name: string; rows: Bar[]; orders: number; before: number; against: string }>;

export const salesOf = (period: Period): number => total(periods[period].rows);

export interface Line {
  id: string;
  name: string;
  detail: string;
  quantity: number;
}

export interface PackOrder {
  id: string;
  customer: string;
  carrier: string;
  pickup: string;
  express?: boolean;
  lines: Line[];
}

const line = (id: string, name: string, detail: string, quantity = 1): Line => ({ id, name, detail, quantity });

export const toPack: PackOrder[] = [
  {
    id: '1042',
    customer: 'Maja Lindqvist',
    carrier: 'PostNord express',
    pickup: '14:00',
    express: true,
    lines: [line('a', 'Fjäll shell jacket', 'Moss, M'), line('b', 'Lin wool base layer', 'Black, M', 2)],
  },
  {
    id: '1041',
    customer: 'Aksel Berg',
    carrier: 'DHL',
    pickup: '16:00',
    lines: [line('c', 'Myr rain trousers', 'Slate, L')],
  },
  {
    id: '1039',
    customer: 'Noor Haddad',
    carrier: 'Instabox',
    pickup: '16:00',
    lines: [line('d', 'Vind fleece', 'Rust, S'), line('e', 'Ull socks', 'Oat, 39 to 42', 3)],
  },
  {
    id: '1038',
    customer: 'Jonas Ek',
    carrier: 'PostNord',
    pickup: '17:30',
    lines: [line('f', 'Kvist day pack', '24 litres')],
  },
];

export interface Low {
  id: string;
  name: string;
  left: number;
  order: number;
  note: string;
}

export const low: Low[] = [
  { id: 'jacket', name: 'Fjäll shell jacket, M', left: 3, order: 40, note: 'Sells out in about 2 days' },
  { id: 'socks', name: 'Ull socks, 39 to 42', left: 11, order: 120, note: 'Sells out in about 5 days' },
  { id: 'pack', name: 'Kvist day pack', left: 6, order: 24, note: 'Sells out in about a week' },
];

export type Kind = 'sent' | 'paid' | 'return' | 'packed' | 'ordered';

export interface Change {
  id: string;
  kind: Kind;
  title: string;
  at: string;
}

export const changes: Change[] = [
  { id: 'c3', kind: 'return', title: 'Elin Sjöberg sent back a rain cape', at: '2026-06-10T10:48' },
  { id: 'c2', kind: 'sent', title: '18 parcels left with PostNord', at: '2026-06-10T09:30' },
  { id: 'c1', kind: 'paid', title: 'Invoice 2041 was paid, SEK 12,480', at: '2026-06-10T08:12' },
];
