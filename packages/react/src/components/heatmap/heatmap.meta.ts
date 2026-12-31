import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Heatmap',
  category: 'charts',
  summary: 'A grid of cells shaded by value, for activity by day or for two things against each other.',
  aliases: ['ContributionGraph', 'ActivityCalendar', 'Matrix chart'],
  anatomy: `<CalendarHeatmap label="Orders per day" data={orders} />

<Heatmap label="Orders by weekday and hour" data={cells} />`,
  parts: ['CalendarHeatmap', 'Heatmap'],
  motion: 'The cell you are on comes loose, and one tooltip glides after your pointer from cell to cell.',
  examples: [
    { id: 'basic', title: 'Activity by day', description: 'A week per column. A year scrolls, starting at the newest end.' },
    { id: 'matrix', title: 'Two things against each other', description: 'Rows and columns take the order of the data.' },
    { id: 'update', title: 'New data', description: 'Cells change shade in place.' },
    { id: 'empty', title: 'No data' },
  ],
  keyboard: [
    { keys: ['ArrowLeft'], does: 'Moves one cell to the left. On a calendar, a week.' },
    { keys: ['ArrowRight'], does: 'Moves one cell to the right.' },
    { keys: ['ArrowUp'], does: 'Moves one cell up. On a calendar, a day.' },
    { keys: ['ArrowDown'], does: 'Moves one cell down.' },
    { keys: ['Home'], does: 'Moves to the start of the row.' },
    { keys: ['End'], does: 'Moves to the end of the row.' },
    { keys: ['Control', 'Home'], does: 'Moves to the first cell.' },
    { keys: ['Control', 'End'], does: 'Moves to the last cell.' },
    { keys: ['Escape'], does: 'Closes the tooltip.' },
  ],
  accessibility: {
    handled: [
      'It is a table with row and column headings, and every cell says its value in text.',
      'One tab stop. Arrow keys move between cells.',
      'The shades stay apart in Windows contrast themes.',
    ],
    yours: ['Give it a `label`.', 'Say the finding in text nearby if the chart is there to make a point.'],
  },
  usage: {
    use: ['Spotting busy and quiet times across many days, or across two categories.'],
    avoid: ['Comparing exact amounts. Use a bar chart or a table.'],
  },
  related: ['chart', 'sparkline', 'table'],
});
