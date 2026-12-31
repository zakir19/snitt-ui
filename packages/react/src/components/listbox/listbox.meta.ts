import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Listbox',
  category: 'selection',
  summary: 'A list that is always on screen, for picking one value or several.',
  aliases: ['ListBox', 'SelectableList', 'MultiSelectList', 'OptionList'],
  anatomy: `<Listbox aria-label="Warehouse">
  <ListboxGroup>
    <ListboxLabel>Sweden</ListboxLabel>
    <ListboxItem value="gbg">Gothenburg</ListboxItem>
  </ListboxGroup>
</Listbox>`,
  parts: ['Listbox', 'ListboxItem', 'ListboxGroup', 'ListboxLabel'],
  motion:
    'The tick draws itself. Chosen rows that touch join into one block, and one on its own comes loose.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'One value. Name the list with a visible heading.' },
    { id: 'multiple', title: 'Several values', description: 'Chosen rows that touch join into one block. Shift picks a range.' },
    { id: 'groups', title: 'Groups and details' },
    { id: 'form', title: 'In a form', description: 'Give it a `name` and each chosen value is sent with the form.' },
  ],
  keyboard: [
    { keys: ['ArrowDown', 'ArrowUp'], does: 'Moves between rows.' },
    { keys: ['Home', 'End'], does: 'Jumps to the first or last row.' },
    { keys: ['Space', 'Enter'], does: 'Chooses the row, or lets it go.' },
    { keys: ['Shift+ArrowDown', 'Shift+ArrowUp'], does: 'With several values, extends the choice over the next row.' },
    { keys: ['A to Z'], does: 'Jumps to the next row that starts with the letters you type.' },
  ],
  accessibility: {
    handled: [
      'It is a real listbox with one tab stop, and says when several rows can be chosen.',
      'Chosen rows have a tick and a different shape, not only a colour.',
    ],
    yours: [
      'Name the list with `aria-labelledby` or `aria-label`.',
      'Keep buttons and links out of the rows. Screen readers read a row as plain text.',
    ],
  },
  usage: {
    use: ['A short list where seeing every choice helps, such as columns, warehouses or members.'],
    avoid: ['Forms that are short on space. Use Select.', 'Long lists people would search. Use Combobox.', 'Actions. Use Dropdown menu.'],
  },
  related: ['select', 'combobox', 'checkbox', 'radio-group'],
});
