import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Bar list',
  category: 'charts',
  summary: 'A ranking with each name inside a bar that shows how it compares.',
  aliases: ['BarList', 'Leaderboard', 'RankedList', 'TopList'],
  anatomy: `<BarList
  data={[
    { name: 'Fjäll shell jacket', value: 248 },
    { name: 'Myr rain trousers', value: 176 },
  ]}
/>`,
  parts: ['BarList'],
  motion:
    'When the numbers change, rows slide past each other to their new places while bars resize and figures roll. The name on a bar changes colour exactly at its edge, also while it moves.',
  examples: [
    { id: 'basic', title: 'Top products', description: 'The largest comes first and the others are measured against it.' },
    { id: 'links', title: 'Links and a limit', description: 'With `href` the whole row is a link. `limit` keeps a long list short until asked.' },
    { id: 'changing', title: 'New numbers', description: 'Change the data and the ranking rearranges itself.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Goes to the next link and to the “Show all” button.' },
    { keys: ['Enter'], does: 'Follows the link, or shows the rest.' },
  ],
  accessibility: {
    handled: [
      'An ordered list, so the place in the ranking is read out. Each row gives its name and figure; the bar is decoration.',
      'The button says whether the list is open.',
    ],
    yours: ['Put a heading above it that says what is ranked and by what.'],
  },
  usage: {
    use: ['Top pages, products or countries, where names are long and the order matters.'],
    avoid: ['Change over time. Use `BarGraph`.'],
  },
  related: ['chart', 'sparkline', 'meter'],
});
