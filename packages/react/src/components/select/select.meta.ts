import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Select',
  category: 'selection',
  summary: 'A field that opens a list to pick one value, or several, from.',
  aliases: ['Dropdown', 'Picker', 'MultiSelect', 'DropdownSelect'],
  anatomy: `<Select items={items}>
  <SelectTrigger>
    <SelectValue placeholder="Pick a carrier" />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup>
      <SelectLabel>Home delivery</SelectLabel>
      <SelectItem value="postnord">PostNord</SelectItem>
    </SelectGroup>
  </SelectContent>
</Select>`,
  parts: [
    'Select',
    'SelectTrigger',
    'SelectValue',
    'SelectContent',
    'SelectItem',
    'SelectGroup',
    'SelectLabel',
    'SelectSeparator',
    'SelectScrollUpButton',
    'SelectScrollDownButton',
  ],
  motion:
    'The list opens out of the field itself, upwards and downwards, with your choice exactly where it was. A row you pick travels back into the field, and the new value swaps in.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Pass `items` so the trigger shows the name of the value, not the value itself.' },
    { id: 'groups', title: 'Groups and details', description: 'A second line or an icon helps when the names alone do not say enough.' },
    { id: 'multiple', title: 'Several values', description: 'The list stays open. With `limit`, a long choice turns into a count.' },
    { id: 'form', title: 'In a form', description: 'Give it a `name` and it is sent with the form. A row with the value `null` clears it again.' },
    { id: 'long', title: 'Long list and sizes', description: 'More than about ten rows are easier to search. Use Combobox for that.' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space', 'ArrowDown'], does: 'Opens the list on the chosen row.' },
    { keys: ['ArrowDown', 'ArrowUp'], does: 'Moves between rows.' },
    { keys: ['Home', 'End'], does: 'Jumps to the first or last row.' },
    { keys: ['A to Z'], does: 'Jumps to the next row that starts with the letters you type, also while the list is closed.' },
    { keys: ['Enter'], does: 'Chooses the row. With one value the list closes.' },
    { keys: ['Escape'], does: 'Closes the list, keeps the value and returns to the trigger.' },
  ],
  accessibility: {
    handled: [
      'The trigger is a combobox that says whether the list is open.',
      'The chosen rows have a tick as well as their state, and descriptions are read after the name.',
      'The value is submitted with the form and works with autofill.',
    ],
    yours: ['Give it a visible label with `FieldLabel`, or an `aria-label` on the trigger. A placeholder is not a label.'],
  },
  usage: {
    use: ['One or a few values from a short, known list.'],
    avoid: [
      'Long lists people would rather search. Use Combobox.',
      'Two or three choices that fit on screen. Use Radio group or Toggle group.',
      'Phone-first forms with plain options. Use Native select.',
    ],
  },
  related: ['native-select', 'combobox', 'listbox', 'radio-group'],
});
