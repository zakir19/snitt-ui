import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Segmented control',
  category: 'selection',
  summary: 'Exactly one choice out of a few, with a piece you can tap or drag.',
  aliases: ['SegmentedButton', 'Switcher', 'RadioButtonGroup', 'PillTabs', 'ViewSwitcher', 'ButtonToggle'],
  anatomy: `<SegmentedControl defaultValue="week" aria-label="Period">
  <SegmentedControlItem value="day">Day</SegmentedControlItem>
  <SegmentedControlItem value="week">Week</SegmentedControlItem>
</SegmentedControl>`,
  parts: ['SegmentedControl', 'SegmentedControlItem'],
  motion:
    'The filled piece slides to your choice, front edge first. You can also drag it: it follows your finger and lands with the speed of your hand.',
  examples: [
    { id: 'basic', title: 'Pick one', description: 'Tap an option, or drag the inked piece to it.' },
    { id: 'form', title: 'In a form', description: 'Give it a `name` and it is submitted like any field.' },
    { id: 'full-width', title: 'Full width' },
    { id: 'icons', title: 'Icons', description: 'Icon-only options need an `aria-label`.' },
    { id: 'sizes', title: 'Sizes' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the chosen option, and out again.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Chooses the previous or next option. Up and Down do the same.' },
    { keys: ['Space'], does: 'Chooses the focused option.' },
  ],
  accessibility: {
    handled: [
      'It is a radio group, so screen readers say how many options there are and which one is chosen.',
      'Dragging is only an extra. Every option can be tapped or chosen with the arrow keys.',
    ],
    yours: ['Name the control with `aria-label` or `aria-labelledby`.'],
  },
  usage: {
    use: ['Two to five short options where one is always the answer, such as a period or a delivery method.'],
    avoid: [
      'More than five options. Use Select or Radio group.',
      'Several at once, such as bold and italic. Use Toggle group.',
      'Switching between panels of content. Use Tabs.',
    ],
  },
  related: ['toggle-group', 'radio-group', 'tabs'],
});
