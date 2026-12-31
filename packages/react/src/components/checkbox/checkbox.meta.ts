import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Checkbox',
  category: 'forms',
  summary: 'A box to tick, on its own or in a group where several answers can be true.',
  aliases: ['CheckboxGroup', 'Tick box', 'Check'],
  anatomy: `<CheckboxGroup aria-labelledby={id}>
  <Field orientation="inline">
    <Checkbox value="email" />
    <FieldLabel>Email</FieldLabel>
  </Field>
</CheckboxGroup>`,
  parts: ['Checkbox', 'CheckboxGroup'],
  motion:
    'The box fills from the middle and the tick is drawn on it. A dash bends into a tick, and back.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'One yes or no answer, inside an inline `Field`.' },
    { id: 'group', title: 'A group', description: 'Several answers that share one value.' },
    {
      id: 'select-all',
      title: 'Select all',
      description: 'Give the group `allValues` and mark one checkbox `parent`. It shows a dash when only some are ticked.',
    },
    { id: 'form', title: 'In a form' },
    { id: 'states', title: 'States' },
  ],
  keyboard: [
    { keys: ['Space'], does: 'Ticks or clears the box.' },
    { keys: ['Enter'], does: 'Submits the form, as a native checkbox does.' },
  ],
  accessibility: {
    handled: [
      'Ticked and mixed states show as a mark, not only as colour.',
      'The edge of an empty box has at least 3:1 contrast.',
      'On touch screens the target is 44 pixels.',
    ],
    yours: ['Name every box with a label.', 'Name a group, with a `FieldLegend` or `aria-labelledby`.'],
  },
  usage: { avoid: ['A setting that applies at once. Use Switch.', 'Only one answer can be true. Use Radio group.'] },
  related: ['switch', 'radio-group', 'choice-card', 'field'],
});
