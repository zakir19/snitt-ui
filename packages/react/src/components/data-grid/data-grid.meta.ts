import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Data grid',
  category: 'collections',
  summary: 'Many rows to sort, filter, select, arrange and edit, with full keyboard support. Built on TanStack Table and Virtual.',
  aliases: ['DataTable', 'Grid', 'Spreadsheet'],
  status: 'preview',
  anatomy: `const column = dataGridColumns<Order>();
const columns = [column('id', { header: 'Order' }), column('total', { header: 'Total', type: 'number' })];

<DataGrid aria-label="Orders" data={orders} columns={columns} />`,
  parts: ['DataGrid'],
  motion:
    'Sort and the rows travel to their new places. Drag a column name and it comes loose while the others step aside. Selected neighbours join into one block, and a filter unfolds from its column.',
  examples: [
    { id: 'basic', title: 'Orders', description: 'Data and columns are enough. Headers sort, filter and resize.' },
    { id: 'selection', title: 'Selection and pages', description: 'Tick rows, or Shift and tick for a range. Actions appear in a bar.' },
    { id: 'editing', title: 'Edit in place', description: 'Double click, press Enter or start typing. Update `data` in `onCellEdit`.' },
    { id: 'details', title: 'Details and pinning', description: 'Rows open to show more. The name stays while you scroll sideways.' },
    { id: 'large', title: 'Ten thousand rows', description: 'Only the rows near the view are on the page.' },
    { id: 'server', title: 'On the server', description: 'With `manual` you sort and page, and the grid shows what you pass.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into the grid, to one cell, and out again.' },
    { keys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], does: 'Moves between cells.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last cell in the row. With Control, in the grid.' },
    { keys: ['PageUp', 'PageDown'], does: 'Moves up or down by a screen of rows.' },
    { keys: ['Enter'], does: 'Sorts from a header, edits a cell, or moves into what a cell holds.' },
    { keys: ['F2'], does: 'Edits a cell, or moves to the buttons of a header.' },
    { keys: ['Escape'], does: 'Drops an edit and returns to the cell.' },
    { keys: ['Space'], does: 'Selects the row.' },
    { keys: ['Shift', 'Space'], does: 'Selects every row from the last one to this one.' },
    { keys: ['Alt', 'ArrowLeft'], does: 'Makes the column narrower or wider, from its header. Also with ArrowRight.' },
    { keys: ['Alt', 'ArrowDown'], does: 'Opens the column menu, from its header.' },
  ],
  accessibility: {
    handled: [
      'A grid with one tab stop, sort state on headers and row numbers that stay right while virtualised.',
      'The focused row stays on the page while you scroll, so focus is never lost.',
      'Sorting, filtering, moving columns and exporting are announced.',
      'Everything that can be dragged also works from a menu or the keyboard.',
      'On touch in a narrow box, columns take less room and the name of a column opens its menu, with sorting and filtering in it.',
    ],
    yours: [
      'Name the grid with `aria-label` or `aria-labelledby`.',
      'Mark the column that names a row with `rowHeader`.',
      'A screen reader in browse mode only reads the rows that are on the page. Offer pages for very long lists.',
    ],
  },
  usage: {
    use: ['Working through many records: sorting, filtering, selecting and editing them.'],
    avoid: ['A short table that is only read. Use Table.', 'A list to pick from. Use Listbox or Combobox.'],
  },
  related: ['table', 'action-bar', 'pagination', 'virtual-list'],
});
