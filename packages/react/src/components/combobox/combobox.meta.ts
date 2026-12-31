import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Combobox',
  category: 'selection',
  summary: 'A field that narrows a list as you type and takes one value, or several, from it.',
  aliases: ['ComboBox', 'SearchSelect', 'MultiSelect', 'TagPicker'],
  anatomy: `<Combobox items={items}>
  <ComboboxInput placeholder="Search products" />
  <ComboboxContent>
    <ComboboxEmpty>No product matches.</ComboboxEmpty>
    <ComboboxList>
      {(item) => (
        <ComboboxItem key={item} value={item}>
          {item}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`,
  parts: [
    'Combobox',
    'ComboboxInput',
    'ComboboxTrigger',
    'ComboboxValue',
    'ComboboxContent',
    'ComboboxList',
    'ComboboxItem',
    'ComboboxGroup',
    'ComboboxLabel',
    'ComboboxCollection',
    'ComboboxEmpty',
    'ComboboxStatus',
    'ComboboxSeparator',
    'ComboboxChips',
    'ComboboxChip',
    'ComboboxChipsInput',
  ],
  motion:
    'The list opens out of the field and follows the number of results. A chosen value lands in the field, and chips close the gap when one is removed.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'The value is one of the items. Text that matches nothing is not kept.' },
    { id: 'multiple', title: 'Several values', description: 'Each pick becomes a chip. Backspace in the empty field takes the last one away.' },
    { id: 'popup', title: 'Button with search', description: 'For a value that is changed rarely, such as who owns an order.' },
    { id: 'groups', title: 'Groups and objects', description: 'Items can be objects. Give each a `value` and a `label`, and groups an `items` list.' },
    { id: 'async', title: 'Search on a server', description: 'Pass `filter={null}`, fetch as the text changes and say what is happening in `ComboboxStatus`.' },
    { id: 'create', title: 'Add a new one', description: 'Offer the typed text as a last row that creates it.' },
  ],
  keyboard: [
    { keys: ['ArrowDown', 'ArrowUp'], does: 'Opens the list and moves through it. Focus stays in the field.' },
    { keys: ['Enter'], does: 'Chooses the highlighted row.' },
    { keys: ['Escape'], does: 'Closes the list. Pressed again, it empties the field.' },
    { keys: ['Backspace'], does: 'In an empty field with chips, takes the last chip away.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves from the field into the chips and back.' },
  ],
  accessibility: {
    handled: [
      'The field is a combobox that points at the highlighted row, so focus never leaves it.',
      'Added and removed chips are announced, and so are the empty and status lines.',
      'Each remove button is named after its chip.',
    ],
    yours: [
      'Give the field a visible label.',
      'For a server search, keep `ComboboxStatus` mounted and change its text, so results are announced.',
    ],
  },
  usage: {
    use: ['Picking from a long list, or several from any list.'],
    avoid: ['Free text where suggestions are optional. Use Autocomplete.', 'A handful of choices. Use Select.'],
  },
  related: ['autocomplete', 'select', 'listbox', 'command'],
});
