import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Autocomplete',
  category: 'selection',
  summary: 'A field for free text that offers suggestions while people type.',
  aliases: ['Typeahead', 'SearchSuggestions', 'Suggest', 'SearchAsYouType'],
  anatomy: `<Autocomplete items={items}>
  <AutocompleteInput placeholder="Search the shop" />
  <AutocompleteContent>
    <AutocompleteList>
      {(item) => (
        <AutocompleteItem key={item} value={item}>
          {item}
        </AutocompleteItem>
      )}
    </AutocompleteList>
  </AutocompleteContent>
</Autocomplete>`,
  parts: [
    'Autocomplete',
    'AutocompleteInput',
    'AutocompleteContent',
    'AutocompleteList',
    'AutocompleteItem',
    'AutocompleteGroup',
    'AutocompleteLabel',
    'AutocompleteCollection',
    'AutocompleteEmpty',
    'AutocompleteStatus',
    'AutocompleteSeparator',
  ],
  motion:
    'Pick a suggestion and the rest of it is wiped in after what you typed, starting at the caret.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Suggestions help, but any text can be sent. The typed part is marked in each row.' },
    { id: 'inline', title: 'Complete in the field', description: 'With `mode="both"` the arrow keys put the highlighted suggestion in the field.' },
    { id: 'search', title: 'Search form', description: 'With `submitOnItemClick` picking a suggestion also sends the form.' },
    { id: 'groups', title: 'Groups and details' },
    { id: 'async', title: 'Suggestions from a server', description: 'Pass `filter={null}`, fetch as the text changes and say what is happening in `AutocompleteStatus`.' },
  ],
  keyboard: [
    { keys: ['ArrowDown', 'ArrowUp'], does: 'Opens the suggestions and moves through them. Focus stays in the field.' },
    { keys: ['Enter'], does: 'Takes the highlighted suggestion. With none highlighted it sends the form.' },
    { keys: ['Escape'], does: 'Closes the suggestions. Pressed again, it empties the field.' },
  ],
  accessibility: {
    handled: [
      'The field is a combobox that points at the highlighted row, so focus never leaves it.',
      'Status and empty lines are announced.',
      'Enter is left alone while someone composes text.',
    ],
    yours: ['Give the field a visible label, or an `aria-label` for a search box.'],
  },
  usage: {
    use: ['Search fields, addresses, email domains and anything else where a new text is as good as a known one.'],
    avoid: ['A value that has to come from the list. Use Combobox.'],
  },
  related: ['combobox', 'search-field', 'input', 'command'],
});
