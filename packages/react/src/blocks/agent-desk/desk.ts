import type { UndoEntry } from '@snitt-ui/react/undo-trail';

export type Kind = 'reply' | 'refund' | 'order' | 'price' | 'delete';

export interface Question {
  id: string;
  kind: Kind;
  agent: string;
  /** What it asks for. */
  title: string;
  why: string;
  /** What it says once it is done. */
  done: string;
  careful?: boolean;
  final?: string;
}

/** What the agents can do. Reading is so harmless that nobody has to think about it. */
export const actions: { id: Kind | 'read'; title: string; description?: string }[] = [
  { id: 'read', title: 'Read orders and customers' },
  { id: 'reply', title: 'Answer customers' },
  { id: 'refund', title: 'Refund orders', description: 'Up to 1 500 kr' },
  { id: 'order', title: 'Order from suppliers' },
  { id: 'price', title: 'Change prices' },
  { id: 'delete', title: 'Delete customers' },
];

export const questions: Question[] = [
  {
    id: 'q1',
    kind: 'refund',
    agent: 'Support agent',
    title: 'Refund 1 295 kr to Maja Lindqvist',
    why: 'The zip on her Tarn jacket broke after two weeks. She sent a photo, and it is under warranty.',
    done: 'Refunded 1 295 kr to Maja Lindqvist',
  },
  {
    id: 'q2',
    kind: 'reply',
    agent: 'Support agent',
    title: 'Answer Noor Haddad about sizes',
    why: '“Hi Noor, the Skog boots run small. Take one size up, and send them back for free if they do not fit.”',
    done: 'Answered Noor Haddad about sizes',
  },
  {
    id: 'q3',
    kind: 'order',
    agent: 'Stock agent',
    title: 'Order 40 Fjell trousers',
    why: 'There are 6 left and 19 were sold last week. Delivery takes three weeks.',
    done: 'Ordered 40 Fjell trousers',
  },
  {
    id: 'q4',
    kind: 'reply',
    agent: 'Support agent',
    title: 'Tell Jonas Ek that his order is late',
    why: '“Hi Jonas, your tent leaves on Thursday, two days later than we said. Sorry about that.”',
    done: 'Told Jonas Ek that his order is late',
  },
  {
    id: 'q5',
    kind: 'price',
    agent: 'Price agent',
    title: 'Lower the Tarn jacket to 1 095 kr',
    why: 'Two other shops went down to 1 099 kr this morning.',
    done: 'Lowered the Tarn jacket to 1 095 kr',
  },
];

/** What was done before you came in. */
export const earlier: UndoEntry[] = [
  { id: 'e1', title: 'Published the rain guide', detail: 'Content agent', needs: ['e2'] },
  { id: 'e2', title: 'Wrote the rain guide', detail: 'Content agent' },
  { id: 'e3', title: 'Paid the invoice from Fjällväv', until: false, reason: 'The money has left. Ask them to send it back' },
];
