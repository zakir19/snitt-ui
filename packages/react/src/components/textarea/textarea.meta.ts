import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Textarea',
  category: 'forms',
  summary: 'Several lines of text, such as a note or a message, in a box that grows with what you write.',
  aliases: ['TextArea', 'Multiline input', 'Autosize textarea'],
  anatomy: `<Field>
  <FieldLabel>Delivery note</FieldLabel>
  <Textarea counter maxLength={280} />
</Field>`,
  parts: ['Textarea'],
  motion:
    'It grows with your text at once. Near the limit, a block comes loose behind the count.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Put it in a `Field` so the label and hint are connected.' },
    { id: 'counter', title: 'With a counter', description: 'The counter changes tone near the limit and says once how much is left.' },
    { id: 'rows', title: 'Rows and sizes', description: 'It starts at `minRows` and scrolls after `maxRows`.' },
    { id: 'template', title: 'Filled by the app', description: 'When your code changes the text, the box eases to its new height.' },
    { id: 'states', title: 'States' },
  ],
  accessibility: {
    handled: [
      'The limit is part of the field’s description, so it is read on focus.',
      'What is left is announced once near the end and once at the limit, not on every key.',
      'On touch screens the text is 16 pixels, so iOS does not zoom in on focus.',
    ],
    yours: ['Give it a visible label.', 'If people must write more than the limit allows, raise the limit instead of cutting them off.'],
  },
  usage: { avoid: ['A single line. Use Input.', 'Formatted text. Use an editor.'] },
  related: ['field', 'input'],
});
