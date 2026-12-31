import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Card',
  category: 'layout',
  summary: 'A surface for one subject, alone or cut from a block with others.',
  aliases: ['Panel', 'Tile', 'Surface', 'ClickableCard'],
  anatomy: `<Card>
  <CardHeader>
    <CardTitle />
    <CardDescription />
    <CardAction />
  </CardHeader>
  <CardContent />
  <CardFooter />
</Card>`,
  parts: ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardAction', 'CardContent', 'CardFooter', 'CardLink', 'CardGroup'],
  motion:
    'A card that is a link rounds off when you point at it and gives when you press it.',
  examples: [
    { id: 'basic', title: 'Card' },
    {
      id: 'link',
      title: 'The whole card is a link',
      description: 'Put a `CardLink` in the title. The card rounds off and gives when pressed. Other buttons still work.',
    },
    { id: 'group', title: 'A block of cards' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the card link, then to the other controls in the card.' },
    { keys: ['Enter'], does: 'Follows the card link.' },
  ],
  accessibility: {
    handled: [
      'A clickable card has one link with a short name, not a link around everything.',
      'The focus ring goes around the whole card.',
    ],
    yours: ['Give the title a heading level with `render`.'],
  },
  usage: {
    use: ['Grouping what belongs to one order, customer or product.'],
    avoid: ['Rows in a list. Use Item.', 'A single number. Use Stat.'],
  },
  related: ['item', 'stat', 'aspect-ratio'],
});
