/** Example data for the start screen: what Nordlund & Co can answer and do on a Friday. */
export interface Answer {
  topic: 'late' | 'sales' | 'returns' | 'stock' | 'shift';
  /** Words that ask for this answer. The start of one is enough. */
  triggers: string[];
  figure: number;
  says: string;
  rows: [string, string][];
  /** Sales by the hour, drawn as a small line. */
  trend?: number[];
  next: { label: string; doing: string; done: string };
}

export const answers: Answer[] = [
  {
    topic: 'late',
    triggers: ['late', 'delayed', 'overdue'],
    figure: 3,
    says: 'orders are late',
    rows: [
      ['NC-4798, Elin Sjöberg', 'Due Monday'],
      ['NC-4802, Tove Ahlgren', 'Due Wednesday'],
      ['NC-4809, Viktor Dahl', 'Due yesterday'],
    ],
    next: { label: 'Email the three customers', doing: 'Emailing three customers', done: 'Three customers told about the delay' },
  },
  {
    topic: 'sales',
    triggers: ['sales', 'sold', 'revenue', 'turnover'],
    figure: 48260,
    says: 'kr sold today, from 31 orders',
    rows: [['Last Friday by this time', '41,900 kr']],
    trend: [2100, 3400, 2900, 4800, 6200, 5100, 7400, 8100, 8260],
    next: { label: 'Open the sales report', doing: 'Building the sales report', done: 'Sales report ready' },
  },
  {
    topic: 'returns',
    triggers: ['returns', 'returned', 'refunds'],
    figure: 2,
    says: 'returns are waiting to be checked',
    rows: [
      ['Fjäll shell jacket, M', 'Aksel Berg'],
      ['Trail boots, 43', 'Omar Nyström'],
    ],
    next: { label: 'Refund both returns', doing: 'Refunding two returns', done: 'Two refunds on their way' },
  },
  {
    topic: 'stock',
    triggers: ['stock', 'boots', 'reorder', 'inventory'],
    figure: 4,
    says: 'pairs of Trail boots in size 43 are left',
    rows: [
      ['Sold this week', '11 pairs'],
      ['Delivery from the supplier', 'About 8 days'],
    ],
    next: { label: 'Order 24 more pairs', doing: 'Sending the order to the supplier', done: '24 pairs of Trail boots ordered' },
  },
  {
    topic: 'shift',
    triggers: ['shift', 'working', 'who', 'staff'],
    figure: 4,
    says: 'people are on shift',
    rows: [
      ['Maja Lindqvist, shop floor', '08 to 16'],
      ['Aksel Berg, warehouse', '07 to 15'],
      ['Noor Haddad, support', '09 to 17'],
      ['Jonas Ek, workshop', '10 to 18'],
    ],
    next: { label: 'Message everyone on shift', doing: 'Sending to four people', done: 'Message sent to the shift' },
  },
];

export const people = [
  { id: 'aksel', name: 'Aksel Berg', role: 'Warehouse' },
  { id: 'noor', name: 'Noor Haddad', role: 'Customer service' },
  { id: 'jonas', name: 'Jonas Ek', role: 'Workshop' },
  { id: 'elin', name: 'Elin Sjöberg', role: 'Customer, Östersund' },
  { id: 'omar', name: 'Omar Nyström', role: 'Customer, Kiruna' },
];

/** The answer a question is after, if it is after one. */
export function answerFor(query: string): Answer | undefined {
  const words = query.toLowerCase().split(/\W+/).filter((word) => word.length > 2);
  return answers.find((answer) => words.some((word) => answer.triggers.some((trigger) => trigger.startsWith(word))));
}
