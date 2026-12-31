import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Separator',
  category: 'layout',
  summary: 'A line between two things, with an optional word in the middle.',
  aliases: ['Divider', 'Rule', 'Hr'],
  anatomy: `<Separator />`,
  parts: ['Separator'],
  motion:
    'One that turns up while you watch draws itself from the middle.',
  examples: [
    { id: 'basic', title: 'Between parts of a page' },
    { id: 'label', title: 'With a word' },
    { id: 'arrives', title: 'One that arrives', description: 'With `draw` it grows out from the middle, so a new divider is noticed.' },
  ],
  accessibility: {
    handled: ['Hidden from screen readers unless you say it means something.'],
    yours: ['Set `decorative={false}` when the line marks where a group of controls or content ends.'],
  },
  usage: {
    use: ['Two parts of a page that space alone does not tell apart.'],
    avoid: ['Parts of one control. Use the cut: a group with a thin gap.'],
  },
  related: ['card', 'item'],
});
