import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Toggle group',
  category: 'actions',
  summary: 'Things that are on or off, side by side in one block, several at once.',
  aliases: ['ToggleButtonGroup', 'MultiToggle', 'WeekdayPicker', 'FormattingButtons'],
  anatomy: `<ToggleGroup multiple defaultValue={['mon']} aria-label="Open on">
  <ToggleGroupItem value="mon">Mon</ToggleGroupItem>
  <ToggleGroupItem value="tue">Tue</ToggleGroupItem>
</ToggleGroup>`,
  parts: ['ToggleGroup', 'ToggleGroupItem'],
  motion:
    'Each one you turn on rounds off and comes loose from the block, and squares up again when you turn it off.',
  examples: [
    { id: 'basic', title: 'Days of the week' },
    { id: 'multiple', title: 'Icons', description: 'Icon-only options need an `aria-label`.' },
    { id: 'sizes', title: 'Sizes' },
    { id: 'vertical', title: 'One or none', description: 'Without `multiple` one can be on at a time, and pressing it again turns it off.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into the group, to one option, and out again.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves between options. Up and Down in a vertical group.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last option.' },
    { keys: ['Space', 'Enter'], does: 'Turns the focused option on or off.' },
  ],
  accessibility: {
    handled: [
      'Each option says whether it is pressed.',
      'An option that is on changes shape as well as colour, so it does not depend on colour vision.',
    ],
    yours: ['Name the group with `aria-label`, and name icon-only options the same way.'],
  },
  usage: {
    use: ['Turning formatting on and off, picking days, or switching filters that work together.'],
    avoid: [
      'One choice out of a few, such as a period or a view. Use Segmented control.',
      'Switching between different content. Use Tabs.',
    ],
  },
  related: ['segmented-control', 'toggle', 'tabs', 'toolbar'],
});
