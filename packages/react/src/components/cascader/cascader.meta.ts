import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Cascader',
  category: 'selection',
  summary: 'Picks one thing through levels, such as a country, then a region, then a city.',
  aliases: ['CascadeSelect', 'ColumnSelect', 'TreeSelect', 'NestedSelect'],
  anatomy: `<Cascader
  aria-label="Pick up in"
  items={places}
/>`,
  parts: ['Cascader'],
  motion:
    'Choose a row and the ink moves to it while the next list unfolds beside it. On a phone the levels slide, one at a time.',
  examples: [
    { id: 'basic', title: 'A place to pick up in' },
    { id: 'search', title: 'With search', description: 'With `selectable="any"` a whole level can be the answer.' },
    { id: 'lazy', title: 'Levels on demand' },
  ],
  keyboard: [
    { keys: ['ArrowDown'], does: 'Opens from the field, then moves down the list.' },
    { keys: ['ArrowUp'], does: 'Moves up the list.' },
    { keys: ['ArrowRight'], does: 'Goes into the level under the row. Left and Right swap in right-to-left.' },
    { keys: ['ArrowLeft'], does: 'Goes back a level.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last row.' },
    { keys: ['Enter'], does: 'Chooses the row, or goes into it.' },
    { keys: ['Escape'], does: 'Closes the list.' },
  ],
  accessibility: {
    handled: [
      'Each level is a listbox named after the row it came from, and rows say when they open a list.',
      'The field is read with its label and the whole chosen path.',
      'The number of matches is said while searching.',
    ],
    yours: ['Label it with `Field` or `aria-label`.'],
  },
  usage: {
    use: ['One choice out of many that sit in real levels.'],
    avoid: ['A short flat list. Use Select.', 'Choosing several. Use Tree view with tick boxes.'],
  },
  related: ['select', 'combobox', 'tree-view'],
});
