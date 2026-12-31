import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Badge',
  category: 'data',
  summary: 'A short status word, or a count that sits on a button.',
  aliases: ['Chip', 'Pill', 'Label', 'Status', 'NotificationBadge', 'Counter'],
  anatomy: `<Badge tone="success">
  <BadgeDot />
  Shipped
</Badge>`,
  parts: ['Badge', 'BadgeDot', 'CountBadge'],
  motion:
    'When a status changes, its word rolls over while the badge takes the new width. A count rolls, and bumps once when it grew.',
  examples: [
    { id: 'statuses', title: 'Order statuses' },
    {
      id: 'advance',
      title: 'A status that moves on',
      description: 'The new word rolls in and the badge grows or shrinks to fit it.',
    },
    { id: 'variants', title: 'Tones and variants' },
    {
      id: 'count',
      title: 'A count on a button',
      description: 'A gap is cut out of the button around the count. The number rolls and bumps once when it grows.',
    },
    { id: 'link', title: 'As a link' },
  ],
  accessibility: {
    handled: [
      'A count on a button is read as that button’s description, for example “Notifications, 3 new”.',
      'The dot is decoration. The word carries the meaning.',
    ],
    yours: ['Write the status in words. Colour alone says nothing to many people.'],
  },
  usage: {
    use: ['A status, type or count next to the thing it describes.'],
    avoid: ['Something people can remove or turn on. Use Tag group.', 'An action. Use Button.'],
  },
  related: ['tag-group', 'status-dot', 'number-ticker'],
});
