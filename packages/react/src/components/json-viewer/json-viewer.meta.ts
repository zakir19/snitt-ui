import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'JSON viewer',
  category: 'data',
  summary: 'A JSON value as a tree to fold, search and copy from.',
  aliases: ['JSONTreeView', 'JsonTree', 'ObjectInspector', 'ReactJson', 'PayloadViewer'],
  anatomy: `<JsonViewer data={order} name="order">
  <JsonViewerSearch />
  <JsonViewerFold />
</JsonViewer>`,
  parts: ['JsonViewer', 'JsonViewerSearch', 'JsonViewerFold'],
  motion:
    'Open a branch with the pointer and the rows below step down. The copy buttons travel with you, and copying runs a stroke over exactly what you took.',
  examples: [
    { id: 'basic', title: 'An order', description: 'Point at a row to copy its value or its path.' },
    { id: 'search', title: 'Search and fold', description: 'A search opens the way to each match. Enter steps to the next.' },
    { id: 'large', title: 'Thousands of items', description: 'A long list is grouped by hundreds, so it stays quick.' },
    { id: 'response', title: 'Long text and every type', description: 'A long string unfolds when you open it.' },
  ],
  keyboard: [
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves to the row above or below.' },
    { keys: ['ArrowRight'], does: 'Opens a branch, then moves into it.' },
    { keys: ['ArrowLeft'], does: 'Closes a branch, or moves to the one it is in.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last row.' },
    { keys: ['Enter', 'Space'], does: 'Opens or closes a branch or a long string.' },
    { keys: ['*'], does: 'Opens every branch beside this one.' },
    { keys: ['Control', 'C'], does: 'Copies the value of the row. Command on a Mac.' },
    { keys: ['Alt', 'C'], does: 'Copies the path of the row.' },
    { keys: ['Tab'], does: 'Moves from the row to its two copy buttons.' },
    { keys: ['Shift', 'Enter'], does: 'In the search field, goes to the previous match.' },
  ],
  accessibility: {
    handled: [
      'A tree with one tab stop. Each row says its key, its value or how much it holds, its level and whether it is open.',
      'A type can be told from how it is written, not only from its colour: quotes, words, figures and braces.',
      'Copying and the number of matches are announced.',
    ],
    yours: ['Name the tree with `aria-label` when there is more than one on a page.'],
  },
  usage: {
    use: ['API responses, webhook payloads, tool calls and settings someone needs to inspect.'],
    avoid: ['Data with a known shape that people read every day. Use Description list or Table.', 'Editing JSON.'],
  },
  related: ['tree-view', 'code-block', 'description-list'],
});
