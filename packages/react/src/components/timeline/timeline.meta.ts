import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Timeline',
  category: 'data',
  summary: 'Things in the order they happened, on a line that is cut at every event.',
  aliases: ['ActivityFeed', 'History', 'Steps', 'OrderTracking', 'Changelog'],
  anatomy: `<Timeline aria-label="Order history">
  <TimelineItem>
    <TimelineMarker />
    <TimelineTitle>Order placed</TimelineTitle>
    <TimelineTime dateTime="2026-06-10T09:12" />
    <TimelineContent>Paid by card.</TimelineContent>
  </TimelineItem>
</Timeline>`,
  parts: ['Timeline', 'TimelineItem', 'TimelineMarker', 'TimelineTitle', 'TimelineTime', 'TimelineContent'],
  motion:
    'A new event drops in at the top: the older ones make room, its marker lands and the line runs down to meet the next one. History never moves by itself.',
  examples: [
    { id: 'basic', title: 'Order history' },
    { id: 'live', title: 'New events', description: 'Add to the start of the list and the rest moves down.' },
    { id: 'horizontal', title: 'Horizontal', description: 'For a few short steps. It stacks when the space is narrow.' },
    { id: 'alternate', title: 'Both sides', description: 'For a story on a wide page. On a phone it is one column.' },
  ],
  accessibility: {
    handled: [
      'An ordered list, so screen readers say how many events there are and where you are.',
      'Dates are real `<time>` elements with a machine readable value.',
      'Markers and lines are decoration and are not read.',
    ],
    yours: [
      'Name the list with `aria-label`.',
      'Say what a marker’s colour or icon means in the title. The marker itself is not read.',
    ],
  },
  usage: {
    use: ['Order tracking, activity logs, release notes.'],
    avoid: ['Steps someone moves through by hand. Use `Stepper`.'],
  },
  related: ['stepper', 'item', 'relative-time'],
});
