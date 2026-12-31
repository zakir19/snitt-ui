import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Stat',
  category: 'data',
  summary: 'A figure with its name and how it has changed.',
  aliases: ['Metric', 'KPI', 'MetricCard', 'Statistic'],
  anatomy: `<Stat>
  <StatLabel>Sales today</StatLabel>
  <StatValue value={48200} />
  <StatDelta value={0.12}>since yesterday</StatDelta>
</Stat>`,
  parts: ['Stat', 'StatLabel', 'StatValue', 'StatDelta', 'StatGroup'],
  motion:
    'When the figure changes its digits roll, and the arrow swings round when the direction does.',
  examples: [
    { id: 'group', title: 'A row of figures' },
    { id: 'live', title: 'Figures that change', description: 'Only the digits that differ roll, and the arrow swings round.' },
    { id: 'single', title: 'On its own' },
  ],
  accessibility: {
    handled: ['The direction is an arrow and a word, not only a colour.', 'A rolling number is read as one number.'],
    yours: [
      'Set `good="down"` where a rise is bad news.',
      'Changes are not announced, because a live dashboard would talk without end. Use `announce()` for one that matters.',
    ],
  },
  usage: {
    use: ['A few figures people check often.'],
    avoid: ['A trend over time. Use a chart.', 'Many figures to compare. Use Table.'],
  },
  related: ['card', 'number-ticker', 'description-list'],
});
