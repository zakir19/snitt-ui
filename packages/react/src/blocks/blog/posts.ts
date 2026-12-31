/** The notes on the blog. In your app these come from your CMS or from Markdown files. */

export type Topic = 'Care' | 'Repairs' | 'Trail';

export interface Section {
  /** The `id` of the section on the page, and the address you can link to. */
  id: string;
  title: string;
  paragraphs: string[];
  /** A numbered list after the paragraphs. */
  steps?: string[];
  /** A table after the paragraphs. The first row is the header. */
  table?: string[][];
}

export interface Post {
  id: string;
  title: string;
  excerpt: string;
  topic: Topic;
  /** ISO date. */
  date: string;
  author: { name: string; role: string };
  sections: Section[];
}

const MAJA = { name: 'Maja Lindqvist', role: 'Store manager' };
const AKSEL = { name: 'Aksel Berg', role: 'Warehouse' };
const NOOR = { name: 'Noor Haddad', role: 'Customer service' };
const JONAS = { name: 'Jonas Ek', role: 'Repair workshop' };

export const POSTS: Post[] = [
  {
    id: 'wash-a-shell',
    title: 'How to wash a shell jacket without ruining it',
    excerpt: 'Dirt and skin oil wear a waterproof jacket out faster than rain does. Washing it is good for it, if you do it right.',
    topic: 'Care',
    date: '2026-12-18',
    author: JONAS,
    sections: [
      {
        id: 'before-you-start',
        title: 'Before you start',
        paragraphs: [
          'Close every zip, flap and strip of hook and loop. An open zip scrapes the face fabric, and open hook and loop picks at everything it meets.',
          'Empty the pockets, then look over the seams. A lifting seam tape is easier to mend before a wash than after it. If you find one, bring the jacket to us first.',
          'Check the drum too. A forgotten paper tissue turns into a thousand pieces that cling to the lining, and they take an evening to pick off.',
        ],
      },
      {
        id: 'wash',
        title: 'Washing',
        paragraphs: [
          'Use a cleaner made for waterproof fabric. Ordinary detergent leaves a film behind that holds water on the surface, and fabric softener is worse.',
          'Run a gentle cycle at 30 degrees with an extra rinse. Wash the jacket alone, or with its matching trousers, so that nothing rough turns in the drum with it.',
        ],
        table: [
          ['Fabric', 'Temperature', 'Tumble dry'],
          ['Three layer shell', '30 °C', 'Low, 20 minutes'],
          ['Two layer shell', '30 °C', 'Low, 10 minutes'],
          ['Waxed cotton', 'Do not wash', 'Never'],
        ],
      },
      {
        id: 'dry',
        title: 'Drying',
        paragraphs: [
          'Hang it up until it stops dripping, then give it a short turn in the dryer on low. The warmth wakes the water repellent finish on the surface.',
          'No dryer? An iron on the lowest setting, with a cloth between, does the same job. Keep it moving and stay off the seam tape.',
          'Dry it all the way before it goes back in the cupboard. A damp shell folded away smells by spring.',
        ],
      },
      {
        id: 'reproof',
        title: 'When to reproof',
        paragraphs: [
          'Flick a few drops of water on the shoulders. If they stay round and roll off, you are done. If they spread into a dark patch, it is time to reproof.',
        ],
        steps: [
          'Wash the jacket and leave it damp.',
          'Spray the repellent evenly on the outside, more on the shoulders and cuffs.',
          'Wipe away what has not soaked in after two minutes.',
          'Dry it with low heat.',
        ],
      },
    ],
  },
  {
    id: 'mend-a-tear',
    title: 'Mending a tear on the trail',
    excerpt: 'A strip of repair tape and five quiet minutes will get your jacket or tent home. Here is how to make it stick.',
    topic: 'Repairs',
    date: '2026-12-04',
    author: JONAS,
    sections: [
      {
        id: 'clean-and-dry',
        title: 'Clean and dry first',
        paragraphs: [
          'Tape will not hold on mud or water. Wipe the fabric with a clean cloth and let it dry. In the rain, do this inside the tent porch or under your pack cover.',
        ],
      },
      {
        id: 'cut-the-patch',
        title: 'Cut the patch round',
        paragraphs: [
          'Cut it at least two centimetres wider than the tear on every side. Round the corners, because a square corner catches and starts to lift.',
          'Lay the edges of the tear together without stretching them, press the patch from the middle outwards and rub it warm with your thumb.',
        ],
      },
      {
        id: 'make-it-last',
        title: 'Make it last at home',
        paragraphs: [
          'A field patch is for the way home. Bring the garment in afterwards and we will replace it with a bonded one that survives the washing machine.',
        ],
      },
    ],
  },
  {
    id: 'winter-layers',
    title: 'Three layers for a cold, still morning',
    excerpt: 'What to wear when it is well below zero and you will stand around as much as you walk.',
    topic: 'Trail',
    date: '2026-11-20',
    author: MAJA,
    sections: [
      {
        id: 'next-to-skin',
        title: 'Next to the skin',
        paragraphs: [
          'Start with thin wool. It stays warm when damp and you can wear it for days. Cotton holds on to sweat and takes the heat with it.',
        ],
      },
      {
        id: 'in-the-middle',
        title: 'In the middle',
        paragraphs: [
          'A fleece or a light down jacket holds the warm air. Choose one with a full zip, so you can open it on the climb and close it at the top.',
        ],
      },
      {
        id: 'on-the-outside',
        title: 'On the outside',
        paragraphs: [
          'Keep the wind out with a shell. Carry one warm jacket more than you need while moving, and put it on the moment you stop, not once you are cold.',
        ],
      },
    ],
  },
  {
    id: 'store-a-down-bag',
    title: 'Where a sleeping bag should spend the summer',
    excerpt: 'Not in its stuff sack. Down that stays squeezed for months does not spring all the way back.',
    topic: 'Care',
    date: '2026-11-06',
    author: NOOR,
    sections: [
      {
        id: 'air-it',
        title: 'Air it first',
        paragraphs: ['Open the zip and hang the bag indoors for a day, out of the sun, until the last of the night is out of it.'],
      },
      {
        id: 'give-it-room',
        title: 'Give it room',
        paragraphs: [
          'Keep it loose in a large cotton bag, or flat under the bed. The stuff sack is for the walk only.',
          'If it has lost its loft, wash it with a down cleaner and dry it on low with two tennis balls.',
        ],
      },
    ],
  },
  {
    id: 'boots-after-winter',
    title: 'Five minutes for your boots after every wet walk',
    excerpt: 'Brush, take out the insoles and let them dry slowly. The radiator is what cracks leather.',
    topic: 'Repairs',
    date: '2026-10-23',
    author: AKSEL,
    sections: [
      {
        id: 'brush',
        title: 'Brush them down',
        paragraphs: ['Grit works into stitches and wears them through. A stiff brush and cold water take care of it.'],
      },
      {
        id: 'dry-slowly',
        title: 'Dry them slowly',
        paragraphs: [
          'Take out the insoles, open the laces wide and leave the boots in a room with moving air. Newspaper inside speeds it up if you change it once.',
        ],
      },
      {
        id: 'wax',
        title: 'Wax when dull',
        paragraphs: ['Full grain leather that looks pale and dry wants wax. Rub in a thin coat and brush it off the next day.'],
      },
    ],
  },
];
