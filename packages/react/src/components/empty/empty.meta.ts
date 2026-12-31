import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Empty',
  category: 'feedback',
  summary: 'What shows where there is nothing: no results, a first visit, an error or a missing page.',
  aliases: ['EmptyState', 'NoResults', 'Result', 'BlankSlate', 'NotFound'],
  anatomy: `<Empty>
  <EmptyMedia>
    <EmptyArt name="search" />
  </EmptyMedia>
  <EmptyTitle>No orders found</EmptyTitle>
  <EmptyDescription>Try a shorter name.</EmptyDescription>
  <EmptyActions />
</Empty>`,
  parts: ['Empty', 'EmptyMedia', 'EmptyArt', 'EmptyTitle', 'EmptyDescription', 'EmptyActions'],
  motion:
    'After something you did, the pieces of the drawing come together, once.',
  examples: [
    { id: 'basic', title: 'No results', description: 'The drawing assembles when the block appears after a search.' },
    { id: 'first-use', title: 'First use', description: 'Say what goes here and give the way to add it.' },
    { id: 'error', title: 'Something failed' },
    { id: 'not-found', title: 'Page not found' },
  ],
  accessibility: {
    handled: ['The drawings are hidden from screen readers. The title is a heading.'],
    yours: [
      'Announce the result of a search, such as “No orders found”, with a live region.',
      'Change the heading level with `render` to fit the page.',
    ],
  },
  usage: {
    use: ['A list, table or page has nothing to show.'],
    avoid: ['Content that is still loading. Use a skeleton.'],
  },
  related: ['skeleton', 'alert', 'button'],
});
