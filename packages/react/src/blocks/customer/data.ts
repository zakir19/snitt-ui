/** One customer of Nordlund & Co, with everything the page shows about her. */

export const NOW = '2026-06-10T11:20';

export const starting = {
  name: 'Elin Sjöberg',
  email: 'elin.sjoberg@kundmail.example',
  phone: '070-174 06 25',
  address: 'Rådhusgatan 41, 831 34 Östersund',
  tags: ['Ski touring', 'Buys in autumn', 'Size M'],
};

export const tagIdeas = ['Ski touring', 'Hiking', 'Buys in autumn', 'Size M', 'Repairs', 'Prefers text messages', 'Wholesale', 'Pays by invoice'];

export type Status = 'open' | 'delivered' | 'returned';

export interface Order {
  id: string;
  placed: string;
  status: Status;
  carrier: string;
  lines: { name: string; detail: string; quantity: number; price: number }[];
}

export const orders: Order[] = [
  {
    id: '2187',
    placed: '2026-06-08',
    status: 'open',
    carrier: 'PostNord',
    lines: [
      { name: 'Lin wool base layer', detail: 'Moss, M', quantity: 2, price: 649 },
      { name: 'Ull socks', detail: 'Grey, 38–40', quantity: 3, price: 149 },
    ],
  },
  {
    id: '2054',
    placed: '2026-04-19',
    status: 'delivered',
    carrier: 'Bring',
    lines: [{ name: 'Sten hiking boots', detail: 'Brown, 39', quantity: 1, price: 2190 }],
  },
  {
    id: '1922',
    placed: '2026-02-02',
    status: 'returned',
    carrier: 'PostNord',
    lines: [{ name: 'Vind fleece', detail: 'Blue, S', quantity: 1, price: 899 }],
  },
  {
    id: '1760',
    placed: '2025-11-14',
    status: 'delivered',
    carrier: 'DHL',
    lines: [
      { name: 'Fjäll shell jacket', detail: 'Anthracite, M', quantity: 1, price: 3495 },
      { name: 'Myr rain trousers', detail: 'Black, M', quantity: 1, price: 1795 },
    ],
  },
];

export const totalOf = (order: Order): number => order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0);

export interface Entry {
  id: string;
  at: string;
  kind: 'note' | 'email' | 'order' | 'return';
  title: string;
  text?: string;
}

export const history: Entry[] = [
  { id: 'e5', at: '2026-06-08T19:42', kind: 'order', title: 'Ordered 5 items in order 2187' },
  { id: 'e4', at: '2026-04-22T10:05', kind: 'note', title: 'Noor Haddad added a note', text: 'Called about boot sizing. She takes 39 with a thick sock.' },
  { id: 'e3', at: '2026-02-09T13:30', kind: 'return', title: 'Returned the Vind fleece', text: 'Too small across the shoulders. Refunded in full.' },
  { id: 'e2', at: '2025-11-20T09:15', kind: 'note', title: 'Jonas Ek added a note', text: 'Wants to hear when the shell jacket comes in moss green.' },
  { id: 'e1', at: '2023-03-04T16:20', kind: 'order', title: 'Became a customer in the Östersund shop' },
];
