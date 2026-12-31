/**
 * The assistant in this block is a script, so it answers without a server.
 * Swap `answer` and `play` for your own model: the screen only needs the parts
 * of each reply and whether it is still coming.
 */
import type { SourceData } from '@snitt-ui/react/sources';
import type { ToolPart, ToolRenderers } from '@snitt-ui/react/tool-call';

/** How often the script moves on, in milliseconds. A word arrives each time. */
export const TICK = 40;
/** Ticks before anything shows. */
const THINK = 14;

interface Call {
  name: string;
  title: string;
  input: Record<string, string | number>;
  output: unknown;
  /** How long it runs, in ticks. */
  ticks: number;
  duration: number;
}

export interface Cited {
  text: string;
  /** The source behind this sentence, counted from 1. */
  cite?: number;
}

export interface Ask {
  title: string;
  values: Record<string, string>;
  approveLabel: string;
}

type Block =
  | { kind: 'tools'; calls: Call[] }
  | { kind: 'text'; text: string }
  | { kind: 'cited'; sentences: Cited[] }
  | { kind: 'approval'; ask: Ask; approved: Block[]; denied: Block[] };

export interface Reply {
  blocks: Block[];
  sources?: SourceData[];
  /** Questions that follow from this answer. */
  next: string[];
}

export type Shown =
  | { kind: 'tools'; parts: ToolPart[] }
  | { kind: 'text'; text: string; writing: boolean }
  | { kind: 'cited'; sentences: Cited[] }
  | { kind: 'approval'; ask: Ask };

export interface Progress {
  blocks: Shown[];
  phase: 'thinking' | 'running' | 'waiting' | 'done';
}

const words = (text: string): string[] => text.split(/(?<=\s)/);

/** How far a reply has come after so many ticks. */
export function play(reply: Reply, tick: number, approved: boolean | undefined): Progress {
  let left = tick - THINK;
  const blocks: Shown[] = [];
  if (left < 0) return { blocks, phase: 'thinking' };
  const queue = [...reply.blocks];

  for (let block = queue.shift(); block; block = queue.shift()) {
    if (block.kind === 'approval') {
      blocks.push({ kind: 'approval', ask: block.ask });
      if (approved === undefined) return { blocks, phase: 'waiting' };
      queue.unshift(...(approved ? block.approved : block.denied));
    } else if (block.kind === 'tools') {
      const parts: ToolPart[] = [];
      blocks.push({ kind: 'tools', parts });
      for (const call of block.calls) {
        const done = left >= call.ticks;
        parts.push({
          type: `tool-${call.name}`,
          toolCallId: call.name,
          title: call.title,
          input: call.input,
          ...(done
            ? { state: 'output-available', output: call.output, duration: call.duration }
            : { state: 'input-available' }),
        });
        if (!done) return { blocks, phase: 'running' };
        left -= call.ticks;
      }
    } else if (block.kind === 'text') {
      const all = words(block.text);
      const writing = left < all.length;
      blocks.push({ kind: 'text', text: writing ? all.slice(0, left).join('') : block.text, writing });
      if (writing) return { blocks, phase: 'running' };
      left -= all.length;
    } else {
      const sentences: Cited[] = [];
      blocks.push({ kind: 'cited', sentences });
      for (const sentence of block.sentences) {
        const all = words(sentence.text);
        if (left < all.length) {
          sentences.push({ text: all.slice(0, left).join('') });
          return { blocks, phase: 'running' };
        }
        sentences.push(sentence);
        left -= all.length;
      }
    }
  }
  return { blocks, phase: 'done' };
}

/** What the copy button takes: the words, without the tools. */
export function replyText(blocks: Shown[]): string {
  return blocks
    .flatMap((block) =>
      block.kind === 'text' ? [block.text] : block.kind === 'cited' ? [block.sentences.map((s) => s.text).join('')] : [],
    )
    .join('\n\n');
}

export const renderers: ToolRenderers = {
  findOrders: { summary: () => 'past their delivery date' },
  checkStock: { summary: (part) => (part.input as { product: string }).product },
  stockLevels: { summary: () => 'under two weeks left' },
  readSales: { summary: () => 'last 30 days' },
  sendEmails: { summary: () => '3 customers' },
  placeOrder: { summary: () => 'Fjällväv AB' },
  searchHelp: { summary: (part) => (part.input as { words: string }).words },
};

const late: Reply = {
  blocks: [
    {
      kind: 'tools',
      calls: [
        {
          name: 'findOrders',
          title: 'Find orders',
          input: { status: 'late' },
          output: ['NC-4798 Aksel Berg', 'NC-4802 Elin Sjöberg', 'NC-4811 Olof Nyström'],
          ticks: 24,
          duration: 640,
        },
        {
          name: 'checkStock',
          title: 'Check stock',
          input: { product: 'Rain jacket, moss, M' },
          output: { inStock: 0, incoming: 40, arrives: '28 December' },
          ticks: 28,
          duration: 910,
        },
      ],
    },
    {
      kind: 'text',
      text: 'Three orders are late, and all three wait for the **rain jacket in moss, size M**. Forty of them arrive on Monday 28 December.\n\n| Order | Customer | Promised |\n| --- | --- | --- |\n| NC-4798 | Aksel Berg | 18 Dec |\n| NC-4802 | Elin Sjöberg | 21 Dec |\n| NC-4811 | Olof Nyström | 22 Dec |\n\nI can write to all three and tell them the new date.',
    },
  ],
  next: ['Email the three customers', 'What should we reorder?'],
};

const email: Reply = {
  blocks: [
    { kind: 'text', text: 'Here is the email. Each customer gets their own, with their name and order number.' },
    {
      kind: 'approval',
      ask: {
        title: 'Send an email to 3 customers',
        approveLabel: 'Send emails',
        values: {
          To: 'Aksel Berg, Elin Sjöberg, Olof Nyström',
          Subject: 'Your jacket ships on 28 December',
          Message: 'We are sorry for the wait. Your rain jacket arrives with us on Monday and leaves the same day.',
        },
      },
      approved: [
        {
          kind: 'tools',
          calls: [
            {
              name: 'sendEmails',
              title: 'Send emails',
              input: { customers: 3 },
              output: { sent: 3, from: 'hej@nordlund.example' },
              ticks: 30,
              duration: 1200,
            },
          ],
        },
        { kind: 'text', text: 'Sent to all three. Their replies go to hej@nordlund.example, and each order has a note about it.' },
      ],
      denied: [{ kind: 'text', text: 'Nothing was sent. Tell me what to change and I will write it again.' }],
    },
  ],
  next: ['What should we reorder?', 'Can Aksel exchange a jacket?'],
};

const reorder: Reply = {
  blocks: [
    {
      kind: 'tools',
      calls: [
        {
          name: 'stockLevels',
          title: 'Read stock levels',
          input: { weeks: 2 },
          output: { products: 3 },
          ticks: 22,
          duration: 580,
        },
        {
          name: 'readSales',
          title: 'Read sales',
          input: { days: 30 },
          output: { orders: 412 },
          ticks: 30,
          duration: 1400,
        },
      ],
    },
    {
      kind: 'text',
      text: 'Three products run out within two weeks if they keep selling as they have:\n\n| Product | In stock | Sold in 30 days |\n| --- | ---: | ---: |\n| Wool socks, two pack | 31 | 118 |\n| Head torch | 6 | 22 |\n| Shell mittens | 9 | 27 |\n\nAll three come from Fjällväv. Their cut-off for this year is today at 14:00.',
    },
  ],
  next: ['Draft the purchase order', 'Which orders are late?'],
};

const purchase: Reply = {
  blocks: [
    { kind: 'text', text: 'This covers six weeks of sales for each product.' },
    {
      kind: 'approval',
      ask: {
        title: 'Order 240 items from Fjällväv',
        approveLabel: 'Place order',
        values: {
          Items: '160 wool socks, 40 head torches, 40 mittens',
          Total: '31 200 kr before VAT',
          Arrives: 'Monday 11 January',
        },
      },
      approved: [
        {
          kind: 'tools',
          calls: [
            {
              name: 'placeOrder',
              title: 'Place order',
              input: { supplier: 'Fjällväv AB' },
              output: { order: 'PO-318', status: 'Received' },
              ticks: 32,
              duration: 1300,
            },
          ],
        },
        { kind: 'text', text: 'Order PO-318 is placed. Noor will see it in the receiving list for 11 January.' },
      ],
      denied: [{ kind: 'text', text: 'No order was placed. Say which numbers to change and I will draft it again.' }],
    },
  ],
  next: ['Which orders are late?', 'Can Aksel exchange a jacket?'],
};

const returns: Reply = {
  blocks: [
    {
      kind: 'tools',
      calls: [
        {
          name: 'searchHelp',
          title: 'Search help pages',
          input: { words: 'exchange jacket' },
          output: ['Returns and exchanges', 'Caring for shell jackets'],
          ticks: 24,
          duration: 420,
        },
      ],
    },
    {
      kind: 'cited',
      sentences: [
        { text: 'Yes. He has 30 days from delivery, and an exchange to another size is free.' },
        { text: ' The jacket can have been tried on outdoors.', cite: 1 },
        { text: ' If he has washed it, ask him to dry it on low heat first, so the water repellent finish comes back.', cite: 2 },
      ],
    },
  ],
  sources: [
    {
      sourceId: 'returns',
      title: 'Returns and exchanges',
      url: 'https://nordlund.example/help/returns',
      snippet: 'You have 30 days from delivery to send something back. Exchanges to another size are free.',
    },
    {
      sourceId: 'care',
      title: 'Caring for shell jackets',
      url: 'https://nordlund.example/guides/shell-care',
      snippet: 'Wash at 30 degrees and dry on low heat to bring back the water repellent finish.',
    },
  ],
  next: ['Which orders are late?', 'What should we reorder?'],
};

export const openers = [
  'Which orders are late?',
  'What should we reorder?',
  'Can Aksel exchange a jacket?',
];

/** Picks the script for a question. */
export function answer(question: string, files: readonly File[]): Reply {
  if (/purchase|draft/i.test(question)) return purchase;
  if (/e-?mail|customers/i.test(question)) return email;
  if (/reorder|stock|running low/i.test(question)) return reorder;
  if (/return|exchange/i.test(question)) return returns;
  if (/late|order|delivery/i.test(question)) return late;
  const got = files.map((file) => file.name).join(', ');
  return {
    blocks: [
      {
        kind: 'text',
        text: got
          ? `I received ${got}. This example runs on a script and does not open files. Connected to your model, the file goes along with the question.`
          : 'This example runs on a script, so it only knows a few things: late orders, what to reorder and how exchanges work.',
      },
    ],
    next: openers,
  };
}
