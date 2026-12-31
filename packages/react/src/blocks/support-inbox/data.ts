/** Example data for the support inbox: a Friday morning at Nordlund & Co. */
export interface Line {
  from: 'customer' | 'team';
  text: string;
  time: string;
}

export interface Draft {
  text: string;
  /** What the assistant read before writing it. */
  basis: string;
}

export interface Ticket {
  id: string;
  name: string;
  email: string;
  city: string;
  since: string;
  orders: number;
  spent: string;
  subject: string;
  waiting: string;
  mine: boolean;
  done: boolean;
  urgent?: string;
  lines: Line[];
  draft?: Draft;
  /** Written when someone asks for a draft that is not there yet. */
  onRequest: Draft;
  order: { id: string; status: string; tone: 'success' | 'warning' | 'info' | 'neutral'; note: string; items: [string, string][]; total: string };
  earlier: { id: string; what: string; total: string }[];
}

export const tickets: Ticket[] = [
  {
    id: 't-311',
    name: 'Aksel Berg',
    email: 'aksel@bergfoto.example',
    city: 'Umeå',
    since: 'March 2023',
    orders: 7,
    spent: '14 280 kr',
    subject: 'Jacket is too small across the shoulders',
    waiting: '12 min',
    mine: true,
    done: false,
    lines: [
      { from: 'customer', time: '08:52', text: 'Hi! The shell jacket arrived yesterday. I like it, but it pulls across the shoulders when I wear a fleece under it.' },
      { from: 'team', time: '08:58', text: 'Hi Aksel, thanks for telling us. Which size did you get, and would you like to try the next one up?' },
      { from: 'customer', time: '09:12', text: 'It is a medium. Yes please, can I swap it for a large? I need it for a trip on Friday next week.' },
    ],
    draft: {
      text: 'Of course. We have the Fjäll shell in large in Gothenburg, so I can send it today and it reaches Umeå on Tuesday.\n\nI will email you a free return label for the medium. Just drop it at any service point within 14 days.',
      basis: 'Exchange policy and order NC-4811',
    },
    onRequest: { text: 'The large leaves Gothenburg today. Your return label for the medium is on its way by email.', basis: 'Order NC-4811' },
    order: {
      id: 'NC-4811',
      status: 'Delivered',
      tone: 'success',
      note: 'Delivered yesterday at 14:06',
      items: [
        ['Fjäll shell jacket, M', '1 895 kr'],
        ['Wool socks, two pairs', '189 kr'],
      ],
      total: '2 084 kr',
    },
    earlier: [
      { id: 'NC-4320', what: 'Trail boots, 43', total: '2 190 kr' },
      { id: 'NC-3968', what: 'Merino base layer', total: '649 kr' },
    ],
  },
  {
    id: 't-309',
    name: 'Elin Sjöberg',
    email: 'elin@fjallsport.example',
    city: 'Östersund',
    since: 'June 2021',
    orders: 23,
    spent: '61 420 kr',
    subject: 'Where is our order of head torches?',
    waiting: '38 min',
    mine: false,
    done: false,
    urgent: 'Late',
    lines: [
      { from: 'customer', time: '08:46', text: 'Good morning. Order NC-4798 was due on Monday and the tracking has not moved since. We have a course starting this weekend, can you find out where it is?' },
    ],
    draft: {
      text: 'Good morning Elin, I am sorry about this. The parcel is stuck at the terminal in Sundsvall.\n\nI have asked PostNord to trace it, and I will send a new box of head torches by express today so you have them before the weekend.',
      basis: 'PostNord tracking and order NC-4798',
    },
    onRequest: { text: 'I have asked PostNord to trace the parcel and will write again before 15:00.', basis: 'Order NC-4798' },
    order: {
      id: 'NC-4798',
      status: 'Delayed',
      tone: 'warning',
      note: 'At the Sundsvall terminal since Monday',
      items: [['Head torch 400, box of 12', '3 540 kr']],
      total: '3 540 kr',
    },
    earlier: [{ id: 'NC-4512', what: 'Sleeping mats, 10', total: '4 900 kr' }],
  },
  {
    id: 't-308',
    name: 'Omar Nyström',
    email: 'omar@vildmarken.example',
    city: 'Kiruna',
    since: 'October 2024',
    orders: 3,
    spent: '7 960 kr',
    subject: 'Can you repair a bent tent pole?',
    waiting: '1 h',
    mine: true,
    done: false,
    lines: [
      { from: 'customer', time: '08:14', text: 'One pole of my two person tent got bent in the storm last week. Do you repair those, or can I buy a single pole?' },
    ],
    onRequest: {
      text: 'Hi Omar, we do both. A single pole costs 149 kr, or our workshop can replace the bent section for 90 kr. Which would you like?',
      basis: 'Workshop price list and order NC-4455',
    },
    order: {
      id: 'NC-4455',
      status: 'Delivered',
      tone: 'success',
      note: 'Delivered on 3 May',
      items: [['Kebne tent, two person', '4 290 kr']],
      total: '4 290 kr',
    },
    earlier: [{ id: 'NC-4101', what: 'Camp stove', total: '890 kr' }],
  },
  {
    id: 't-305',
    name: 'Tove Ahlgren',
    email: 'tove@kustliv.example',
    city: 'Visby',
    since: 'January 2022',
    orders: 11,
    spent: '22 730 kr',
    subject: 'Invoice with our company number',
    waiting: '2 h',
    mine: false,
    done: false,
    lines: [{ from: 'customer', time: '07:31', text: 'Could you send the invoice for NC-4776 again, with our company number on it? The bookkeeper needs it this week.' }],
    draft: {
      text: 'Hi Tove, here is the invoice for NC-4776 with your company number added. Future orders from your account will have it too.',
      basis: 'Invoice 2041 and your account settings',
    },
    onRequest: { text: 'The new invoice is on its way to your inbox.', basis: 'Order NC-4776' },
    order: {
      id: 'NC-4776',
      status: 'Invoiced',
      tone: 'info',
      note: 'Payment due on 24 June',
      items: [['Rain cover, 40 litres, 6', '1 134 kr']],
      total: '1 134 kr',
    },
    earlier: [{ id: 'NC-4630', what: 'Dry bags, 20', total: '3 180 kr' }],
  },
  {
    id: 't-301',
    name: 'Viktor Dahl',
    email: 'viktor@skogsbutiken.example',
    city: 'Falun',
    since: 'August 2023',
    orders: 5,
    spent: '9 310 kr',
    subject: 'Thank you for the quick exchange',
    waiting: 'Yesterday',
    mine: true,
    done: true,
    lines: [
      { from: 'customer', time: '15:02', text: 'The new boots fit perfectly. Thanks for sorting it so fast.' },
      { from: 'team', time: '15:20', text: 'Glad to hear it, Viktor. Enjoy the trails.' },
    ],
    onRequest: { text: 'You are welcome. Come back any time.', basis: 'Order NC-4702' },
    order: {
      id: 'NC-4702',
      status: 'Delivered',
      tone: 'success',
      note: 'Delivered on 2 June',
      items: [['Trail boots, 44', '2 190 kr']],
      total: '2 190 kr',
    },
    earlier: [],
  },
];
