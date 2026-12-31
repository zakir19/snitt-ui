/** Stands in for what your own shop would answer. Today is Wednesday 10 June 2026. */

export const TODAY = '2026-06-10';

export type Status = 'unpaid' | 'new' | 'packed' | 'sent' | 'returned';

export const statuses: { value: Status; label: string; tone: 'warning' | 'info' | 'primary' | 'success' | 'neutral' }[] = [
  { value: 'unpaid', label: 'Unpaid', tone: 'warning' },
  { value: 'new', label: 'To pack', tone: 'info' },
  { value: 'packed', label: 'Packed', tone: 'primary' },
  { value: 'sent', label: 'Sent', tone: 'success' },
  { value: 'returned', label: 'Returned', tone: 'neutral' },
];

export const products = [
  { value: 'jacket', label: 'Fjäll shell jacket', price: 1895 },
  { value: 'layer', label: 'Lin wool base layer', price: 649 },
  { value: 'trousers', label: 'Myr rain trousers', price: 1195 },
  { value: 'fleece', label: 'Vind fleece', price: 895 },
  { value: 'socks', label: 'Ull socks', price: 129 },
  { value: 'pack', label: 'Kvist day pack', price: 995 },
];

export interface Line {
  product: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  customer: string;
  email: string;
  address: string;
  status: Status;
  placed: string;
  lines: Line[];
  total: number;
}

export const totalOf = (lines: Line[]): number => lines.reduce((sum, line) => sum + line.quantity * line.price, 0);

const people = [
  ['Maja Lindqvist', 'Sveavägen 14, Stockholm'],
  ['Aksel Berg', 'Storgatan 3, Umeå'],
  ['Noor Haddad', 'Linnégatan 41, Göteborg'],
  ['Jonas Ek', 'Drottninggatan 8, Uppsala'],
  ['Elin Sjöberg', 'Södra Förstadsgatan 22, Malmö'],
  ['Omar Nilsson', 'Kyrkgatan 5, Östersund'],
  ['Sara Holm', 'Hamngatan 17, Luleå'],
] as const;

export const emailOf = (name: string): string => `${name.toLowerCase().replaceAll('ö', 'o').replaceAll(' ', '.')}@post.example`;

export function makeOrder(number: number, person: number, status: Status, placed: string, picks: [string, number][]): Order {
  const [customer, address] = people[person % people.length]!;
  const lines = picks.map(([value, quantity]) => {
    const product = products.find((item) => item.value === value)!;
    return { product: product.label, quantity, price: product.price };
  });
  return { id: `NL-${number}`, customer, address, email: emailOf(customer), status, placed, lines, total: totalOf(lines) };
}

export const start: Order[] = [
  makeOrder(1042, 0, 'new', '2026-06-10', [['jacket', 1], ['layer', 2]]),
  makeOrder(1041, 1, 'new', '2026-06-10', [['trousers', 1]]),
  makeOrder(1040, 4, 'unpaid', '2026-06-10', [['pack', 1], ['socks', 2]]),
  makeOrder(1039, 2, 'new', '2026-06-09', [['fleece', 1], ['socks', 3]]),
  makeOrder(1038, 3, 'new', '2026-06-09', [['pack', 1]]),
  makeOrder(1037, 5, 'packed', '2026-06-09', [['jacket', 1]]),
  makeOrder(1036, 6, 'packed', '2026-06-08', [['layer', 1], ['socks', 4]]),
  makeOrder(1035, 0, 'sent', '2026-06-08', [['fleece', 2]]),
  makeOrder(1034, 2, 'unpaid', '2026-06-07', [['jacket', 1], ['trousers', 1]]),
  makeOrder(1033, 1, 'sent', '2026-06-06', [['socks', 6]]),
  makeOrder(1032, 4, 'returned', '2026-06-05', [['trousers', 1]]),
  makeOrder(1031, 5, 'sent', '2026-06-04', [['pack', 2]]),
  makeOrder(1030, 3, 'sent', '2026-06-03', [['jacket', 1], ['socks', 1]]),
  makeOrder(1029, 6, 'sent', '2026-06-02', [['layer', 3]]),
];

/** What a refresh brings in. */
export const incoming: Order = makeOrder(1043, 6, 'new', TODAY, [['fleece', 1], ['layer', 1]]);
