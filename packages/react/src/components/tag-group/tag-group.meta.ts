import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tag group',
  category: 'selection',
  summary: 'Short labels you can remove, or pick as filters.',
  aliases: ['Chips', 'ChipGroup', 'Tags', 'FilterChips', 'Pills'],
  anatomy: `<TagGroup aria-label="Sizes" onRemove={remove}>
  <Tag value="m">Medium</Tag>
</TagGroup>`,
  parts: ['TagGroup', 'Tag'],
  motion:
    'Remove a tag and the others close the gap. A picked one comes loose.',
  examples: [
    { id: 'removable', title: 'Remove', description: 'Delete removes the focused tag and focus moves to its neighbour.' },
    { id: 'filters', title: 'Filters', description: 'A tag that is on rounds off as well as changing colour.' },
    { id: 'both', title: 'Pick and remove' },
    { id: 'static', title: 'Read only' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into the group, to one tag, and out again.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves between tags.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last tag.' },
    { keys: ['Space'], does: 'Turns a filter on or off.' },
    { keys: ['Delete', 'Backspace'], does: 'Removes the tag.' },
  ],
  accessibility: {
    handled: [
      'Each remove button says which tag it removes.',
      'Removing a tag moves focus to a neighbour and says what was removed.',
    ],
    yours: ['Name the group with `aria-label`.', 'Give `textValue` when a tag holds more than plain text.'],
  },
  usage: {
    use: ['Chosen filters, recipients, labels on a product.'],
    avoid: ['A status that nobody changes. Use Badge.'],
  },
  related: ['badge', 'toggle-group', 'combobox'],
});
