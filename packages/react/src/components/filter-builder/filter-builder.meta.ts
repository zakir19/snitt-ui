import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Filter builder',
  category: 'forms',
  summary: 'Lets people build conditions on a list, joined with and or or, as plain JSON.',
  aliases: ['QueryBuilder', 'Filters', 'RuleBuilder', 'AdvancedFilter'],
  anatomy: `<FilterBuilder fields={fields} value={filter} onValueChange={setFilter} />`,
  parts: ['FilterBuilder'],
  motion:
    'A new condition settles in while the others make room. The piece you are working in comes loose from the block, and changing “and” rolls every join word over together.',
  examples: [
    {
      id: 'basic',
      title: 'Filter a list of orders',
      description: '`matchesFilter` tests a record against the value. Conditions that are not filled in yet are ignored.',
    },
    {
      id: 'groups',
      title: 'Groups',
      description: 'A group is one level of brackets, with its own join word.',
    },
    {
      id: 'url',
      title: 'Keep it in the address',
      description: '`filterToParam` writes the filter as a query parameter. Read it once with `filterFromParam` when the page opens.',
    },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through field, operator, value and remove of each condition.' },
    { keys: ['Enter', 'Space'], does: 'Opens a list or calendar, or presses a button.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves in a list, and steps a number.' },
    { keys: ['Escape'], does: 'Closes a list or calendar.' },
  ],
  accessibility: {
    handled: [
      'Each condition is a named group, and every control in it has a name.',
      'Adding and removing are announced, and focus moves to the new condition or the neighbour of a removed one.',
      'The join word is written out in every row.',
    ],
    yours: ['Say how many results are left, and announce it when it changes.'],
  },
  usage: {
    use: ['Admin lists where people combine several conditions, and want to save or share them.'],
    avoid: [
      'One or two fixed filters. A Select or a Toggle group beside the list is quicker.',
      'Searching by text alone. Use Search field.',
    ],
  },
  related: ['select', 'data-grid', 'table', 'search-field'],
});
