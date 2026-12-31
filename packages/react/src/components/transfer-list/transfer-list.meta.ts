import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Transfer list',
  category: 'selection',
  summary: 'Two lists side by side, to move things from what there is to what you picked.',
  aliases: ['Transfer', 'DualListBox', 'PickList', 'Shuttle'],
  anatomy: `<TransferList
  items={staff}
  sourceTitle="Staff"
  targetTitle="Weekend shift"
/>`,
  parts: ['TransferList'],
  motion: 'Move rows and they travel across to the other list, one after another, while the rest close up.',
  examples: [
    { id: 'basic', title: 'Choose people' },
    { id: 'details', title: 'With a second line', description: 'A disabled row stays where it is.' },
    { id: 'form', title: 'In a form', description: 'With `name` the second list is sent with the form.' },
  ],
  keyboard: [
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves through a list.' },
    { keys: ['Space'], does: 'Chooses or clears the row.' },
    { keys: ['Control', 'Enter'], does: 'Moves the chosen rows, or the focused one, to the other list. Command on a Mac.' },
    { keys: ['Tab'], does: 'Goes between the search boxes, the lists and the buttons.' },
  ],
  accessibility: {
    handled: [
      'Each list is a listbox named by its heading.',
      'A move is said out loud, and focus stays where it was.',
      'Double click and the buttons do the same, so nothing needs dragging.',
    ],
  },
  usage: {
    use: ['Picking several from a longer set where the result matters as much as the choice.'],
    avoid: ['A handful of options. Use checkboxes.', 'Picking in a tight form. Use Combobox with multiple values.'],
  },
  related: ['listbox', 'combobox', 'checkbox'],
});
