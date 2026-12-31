import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Chart',
  category: 'charts',
  summary: 'Line, area, bar, donut, radar and scatter graphs that look right from data alone, plus parts for your own Recharts charts.',
  aliases: ['Graph', 'LineChart', 'AreaChart', 'BarChart', 'PieChart', 'DonutChart', 'RadarChart', 'ScatterChart', 'Recharts'],
  anatomy: `<LineGraph
  label="Sales per month"
  data={sales}
  index="month"
  series={['stores', 'online']}
/>`,
  parts: [
    'LineGraph',
    'AreaGraph',
    'BarGraph',
    'DonutGraph',
    'RadarGraph',
    'ScatterGraph',
    'ChartContainer',
    'ChartTooltip',
    'ChartTooltipContent',
    'ChartLegend',
    'ChartLegendContent',
    'ChartStyle',
  ],
  motion:
    'Point at a bar or a slice and it comes loose while its neighbours make room. New values carry every mark to where it belongs. Change the range and the axis draws back or moves in, so you can follow the days you were looking at.',
  examples: [
    { id: 'basic', title: 'Line graph', description: 'Give it rows, the field that names them and the fields to draw. ISO months and days are written for the locale.' },
    { id: 'bars', title: 'Bars with new data', description: 'Change the data and the bars travel to their new heights.' },
    { id: 'range', title: 'Changing the range', description: 'Name the rows by their dates. Days that stay are followed while the axis draws back or moves in.' },
    { id: 'stacked', title: 'Stacked', description: 'Parts of a total, with a cut between the pieces.' },
    { id: 'horizontal', title: 'Lying down', description: 'For long names. The values stand at the ends of the bars.' },
    { id: 'donut', title: 'Donut', description: 'The middle shows the total, or the slice you point at. The list names every slice.' },
    { id: 'radar', title: 'Radar', description: 'A few things compared on several measures of one scale.' },
    { id: 'scatter', title: 'Scatter', description: 'Whether two numbers move together.' },
    {
      id: 'parts',
      title: 'Your own Recharts chart',
      description: 'The same parts as shadcn/ui. Import Recharts as a namespace, so its names never clash with these.',
    },
  ],
  keyboard: [
    { keys: ['ArrowRight'], does: 'Looks at the next point and reads it out.' },
    { keys: ['ArrowLeft'], does: 'Looks at the previous point. In right-to-left pages the two arrows swap.' },
    { keys: ['ArrowDown'], does: 'The next point, in either reading direction.' },
    { keys: ['ArrowUp'], does: 'The previous point.' },
    { keys: ['Home'], does: 'First point.' },
    { keys: ['End'], does: 'Last point.' },
    { keys: ['Escape'], does: 'Puts the tooltip away.' },
  ],
  accessibility: {
    handled: [
      'Every graph carries a real table of its numbers for screen readers, and a button that shows it.',
      'Points can be walked with the keyboard and are read out.',
      'Several series are told apart by the legend and the tooltip, not by colour alone. Stacked pieces and slices have a cut between them.',
    ],
    yours: ['Give each graph a `label` that says what it shows.', 'Keep to three groups in a scatter graph.'],
  },
  usage: {
    use: ['The shape of the numbers is the point: a trend, a ranking, a share.'],
    avoid: ['One figure. Use `Stat`.', 'A trend in a table cell. Use `Sparkline`.', 'A short ranking with names. `BarList` is lighter and needs no Recharts.'],
  },
  related: ['sparkline', 'bar-list', 'heatmap', 'gauge', 'stat'],
});
