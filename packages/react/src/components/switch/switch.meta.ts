import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Switch',
  category: 'forms',
  summary: 'A setting that is on or off and applies as soon as you flip it.',
  aliases: ['Toggle switch', 'Toggle'],
  anatomy: `<Field orientation="horizontal">
  <FieldLabel>Order emails</FieldLabel>
  <Switch />
</Field>`,
  parts: ['Switch'],
  motion:
    'The thumb leans towards where it is going while you hold it, then stretches across. On, it grows and fills.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'In a horizontal `Field` the switch sits at the end of the row.' },
    { id: 'pending', title: 'Saving', description: 'Keep the new value while you save, and set it back if saving fails.' },
    { id: 'sizes', title: 'Sizes' },
    { id: 'states', title: 'States' },
  ],
  keyboard: [
    { keys: ['Space'], does: 'Turns it on or off.' },
    { keys: ['Enter'], does: 'Turns it on or off.' },
  ],
  accessibility: {
    handled: [
      'On and off differ in the thumb’s size, place and fill, not only in colour.',
      'While saving it keeps focus, is marked busy and says so.',
    ],
    yours: ['Name it after the setting, not the action. “Order emails”, not “Turn on order emails”.', 'Keep the name the same when it flips.'],
  },
  usage: { avoid: ['A choice that is only saved with a form. Use Checkbox.'] },
  related: ['checkbox', 'toggle', 'field'],
});
