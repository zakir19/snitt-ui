import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Pagination',
  category: 'navigation',
  summary: 'Moves through a long list one page at a time.',
  aliases: ['Pager', 'PageNavigation', 'Paginator'],
  anatomy: `<PaginationBar page={page} pageCount={12} onPageChange={setPage} />`,
  parts: [
    'PaginationBar',
    'PaginationPageSize',
    'Pagination',
    'PaginationContent',
    'PaginationItem',
    'PaginationLink',
    'PaginationPrevious',
    'PaginationNext',
    'PaginationEllipsis',
  ],
  motion:
    'The filled piece slides to the page you chose. Numbers that change roll over.',
  examples: [
    {
      id: 'basic',
      title: 'Pages of a list',
      description: 'In a narrow space the numbers make way for “Page 3 of 12”.',
    },
    { id: 'table', title: 'With a page size', description: 'Go back to the first page when the size changes.' },
    { id: 'links', title: 'As links', description: 'With `getHref` every page has its own address.' },
    { id: 'parts', title: 'Built from parts' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves between the arrows and the page numbers.' },
    { keys: ['Enter', 'Space'], does: 'Goes to the focused page. Links follow Enter only.' },
  ],
  accessibility: {
    handled: [
      'It is a named navigation landmark and the current page is marked.',
      'A new page is announced, and focus follows the current number.',
      'At the first and last page the arrows stay focusable and say they are unavailable.',
    ],
    yours: ['Give each pagination its own name when a page has two.'],
  },
  usage: {
    use: ['Long sets of results where people need to return to a place.'],
    avoid: ['A few dozen rows. Show them all.'],
  },
  related: ['breadcrumb', 'stepper', 'number-ticker'],
});
