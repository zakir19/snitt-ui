import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Sparkline',
  category: 'charts',
  summary: 'A small trend line or row of bars, with the trend said in words.',
  aliases: ['SparkChart', 'MiniChart', 'Trend', 'Microchart'],
  anatomy: `<Sparkline label="Orders, last 14 days" data={[31, 28, 40, 44, 52]} />`,
  parts: ['Sparkline'],
  motion: 'Still until new data arrives. Then the line takes one even step: it slides along for a new point, or each point goes to its new height.',
  examples: [
    { id: 'basic', title: 'Beside a figure', description: 'The label says what is counted. The trend is added for screen readers.' },
    { id: 'variants', title: 'Line, area and bars', description: 'The newest value is marked. A text colour on the element recolours it.' },
    { id: 'table', title: 'In a table', description: 'One small picture per row.' },
    { id: 'live', title: 'New data', description: 'Each new point pushes the oldest out.' },
  ],
  accessibility: {
    handled: ['It is one image whose name gives the direction, the change, and the lowest and highest values.'],
    yours: ['Show the current figure in text nearby when it matters. A sparkline gives the shape, not the number.'],
  },
  usage: {
    use: ['The direction of a figure at a glance.'],
    avoid: ['Reading exact values. Use `LineGraph`, which has a tooltip and a table.'],
  },
  related: ['chart', 'stat', 'bar-list'],
});
