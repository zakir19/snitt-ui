import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Search field',
  category: 'forms',
  summary: 'A search box with a clear button, a loading state and an optional keyboard shortcut.',
  aliases: ['SearchInput', 'SearchBox', 'SearchBar'],
  anatomy: `<SearchField aria-label="Search orders" onSearch={search} />`,
  parts: ['SearchField'],
  motion:
    'A button slides in to clear what you typed. If a search takes a moment, the magnifier makes way for a spinner.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Name it with `aria-label` or a `Field` label. A placeholder is not a name.' },
    { id: 'loading', title: 'Searching as you type', description: 'Set `loading` while you wait for results.' },
    { id: 'shortcut', title: 'With a shortcut', description: '`mod` is Command on Apple and Control elsewhere.' },
    { id: 'sizes', title: 'Sizes and states' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Calls `onSearch`.' },
    { keys: ['Escape'], does: 'Empties the field. When it is already empty, the dialog around it can close.' },
  ],
  accessibility: {
    handled: [
      'It is a search box to screen readers.',
      'The clear button is named, and focus goes back to the input after it.',
      'Loading is read out only when it lasts.',
    ],
    yours: [
      'Name it with `aria-label` or a label.',
      'Say how many results there are, with `announce()` from `@snitt-ui/react/lib/announce`.',
      'Put it in a `<search>` element or a form with `role="search"` when it searches the whole site.',
    ],
  },
  usage: {
    use: ['Filtering a list or a table, and searching a site.'],
    avoid: ['Picking one value from a list. Use Combobox.'],
  },
  related: ['input-group', 'combobox', 'autocomplete', 'kbd'],
});
