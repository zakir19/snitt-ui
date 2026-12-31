import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Native select',
  category: 'forms',
  summary: 'The browser’s own picker for one value from a short list.',
  aliases: ['Select', 'HTMLSelect', 'Dropdown'],
  anatomy: `<NativeSelect>
  <NativeSelectOption value="">Pick a country</NativeSelectOption>
  <NativeSelectOptGroup label="Nordics">
    <NativeSelectOption value="se">Sweden</NativeSelectOption>
  </NativeSelectOptGroup>
</NativeSelect>`,
  parts: ['NativeSelect', 'NativeSelectOption', 'NativeSelectOptGroup'],
  motion:
    'Where the browser allows it, the list opens out of the field. On a phone it is the picker people already know.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Put it in a `Field` for the label and hint. An empty first value works as the placeholder.' },
    { id: 'groups', title: 'Groups and sizes' },
    { id: 'form', title: 'In a form', description: '`required` with an empty first value asks for a choice. Inside a Base UI `Form` the message shows under the field.' },
  ],
  keyboard: [
    { keys: ['Space', 'Enter', 'ArrowDown'], does: 'Opens the picker. The exact keys follow the platform.' },
    { keys: ['A to Z'], does: 'Jumps to a choice that starts with the letters you type.' },
    { keys: ['Escape'], does: 'Closes the picker and keeps the value.' },
  ],
  accessibility: {
    handled: [
      'It is a real `select`, so screen readers, autofill and forms treat it as one.',
      'On touch screens the system’s picker opens, with its own large targets.',
    ],
    yours: ['Give it a visible label.'],
  },
  usage: {
    use: ['Countries, units, years and other plain lists, above all on phones.'],
    avoid: ['Rows with icons or a second line. Use Select.', 'Long lists people would search. Use Combobox.'],
  },
  related: ['select', 'field', 'radio-group'],
});
