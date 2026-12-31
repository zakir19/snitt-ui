import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Input',
  category: 'forms',
  summary: 'A single line of text, such as a name, an email address or a link.',
  aliases: ['TextField', 'TextInput', 'Textbox'],
  anatomy: `<Field>
  <FieldLabel>Work email</FieldLabel>
  <Input type="email" autoComplete="email" />
</Field>`,
  parts: ['Input'],
  motion:
    'The edge answers when you focus it. What you type never waits for an animation.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Put it in a `Field` so the label, hint and error are connected.' },
    { id: 'sizes', title: 'Sizes' },
    { id: 'states', title: 'States', description: 'Prefer read-only over disabled when the value still matters.' },
  ],
  accessibility: {
    handled: [
      'The edge has at least 3:1 contrast with the page, so the field can be found without its text.',
      'On touch screens the text is 16 pixels, so iOS does not zoom in on focus.',
    ],
    yours: [
      'Give it a visible label. A placeholder disappears as soon as someone types.',
      'Set `type`, `inputMode` and `autoComplete`, so phones show the right keyboard and browsers can fill it in.',
    ],
  },
  usage: {
    avoid: ['Amounts and quantities. Use Number field.', 'Several lines. Use Textarea.', 'Picking from a list. Use Select or Combobox.'],
  },
  related: ['field', 'textarea', 'number-field', 'input-group'],
});
