import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Table',
  category: 'collections',
  summary: 'A real HTML table that renders on the server, with a sticky header, selection and a phone layout.',
  aliases: ['DataTable', 'SimpleTable'],
  anatomy: `<Table aria-label="Invoices">
  <TableHeader>
    <TableRow>
      <TableHead>Invoice</TableHead>
      <TableHead numeric>Amount</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>INV-1042</TableCell>
      <TableCell numeric>2 450 kr</TableCell>
    </TableRow>
  </TableBody>
</Table>`,
  parts: ['Table', 'TableHeader', 'TableBody', 'TableFooter', 'TableRow', 'TableHead', 'TableCell', 'TableCaption'],
  motion: 'Tick a row and its front fills. Ticked neighbours join into one block with round outer corners. A new row arrives in colour, then the colour fades.',
  examples: [
    { id: 'basic', title: 'Invoices', description: 'A caption names the table and a footer row holds the total.' },
    { id: 'selection', title: 'Selected rows', description: 'Pass `selected` to the row and show a ticked box in it.' },
    { id: 'sticky', title: 'Sticky header', description: 'Give the box a height and the column names stay while the rows scroll.' },
    { id: 'stack', title: 'On a phone', description: 'With `stack`, a narrow table lists each row. Give every cell but the first a `label`.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the box around the table while it can scroll.' },
    { keys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], does: 'Scrolls the focused box.' },
  ],
  accessibility: {
    handled: [
      'Real table markup, which keeps its meaning in the phone layout.',
      'A box that overflows can be focused and is named after the table.',
    ],
    yours: ['Name the table with a caption or `aria-label`.', 'Name each selection box after its row.'],
  },
  usage: {
    use: ['Showing rows of the same kind of data that people read and compare.'],
    avoid: ['Sorting, filtering, editing or thousands of rows. Use Data grid.', 'A few facts about one thing. Use Description list.'],
  },
  related: ['data-grid', 'description-list', 'checkbox', 'action-bar'],
});
