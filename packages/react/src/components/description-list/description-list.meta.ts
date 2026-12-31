import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Description list',
  category: 'data',
  summary: 'Names and values, side by side when there is room.',
  aliases: ['DataList', 'Descriptions', 'KeyValue', 'Properties', 'DetailList'],
  anatomy: `<DescriptionList>
  <DescriptionTerm>Customer</DescriptionTerm>
  <DescriptionDetails>Maja Lindqvist</DescriptionDetails>
</DescriptionList>`,
  parts: ['DescriptionList', 'DescriptionTerm', 'DescriptionDetails'],
  motion:
    'When a value changes, the new one rises out of its own line.',
  examples: [
    { id: 'basic', title: 'Order details' },
    { id: 'stacked', title: 'Stacked' },
    { id: 'changing', title: 'A value changes', description: 'The new value rises into place, so you see what changed.' },
  ],
  accessibility: {
    handled: ['It is a real description list, so each value is tied to its name.'],
    yours: ['Announce a change that matters with `announce()`. The movement is only for people who see it.'],
  },
  usage: {
    use: ['Facts about one thing.'],
    avoid: ['The same facts about many things. Use Table.', 'Editable values. Use Field.'],
  },
  related: ['item', 'stat', 'card'],
});
