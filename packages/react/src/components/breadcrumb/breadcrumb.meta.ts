import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Breadcrumb',
  category: 'navigation',
  summary: 'Shows where a page sits and links back to the levels above it.',
  aliases: ['Breadcrumbs', 'Trail', 'Path'],
  anatomy: `<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/orders">Orders</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem>
      <BreadcrumbPage>Order 4812</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`,
  parts: [
    'Breadcrumb',
    'BreadcrumbList',
    'BreadcrumbItem',
    'BreadcrumbLink',
    'BreadcrumbPage',
    'BreadcrumbSeparator',
    'BreadcrumbEllipsis',
    'BreadcrumbTrail',
  ],
  motion:
    'The filled piece marks where you are. Go up a level and it travels to that name, leaving the old one behind as a link.',
  examples: [
    { id: 'basic', title: 'Three levels' },
    {
      id: 'trail',
      title: 'Folds when there is no room',
      description: '`BreadcrumbTrail` takes a list of crumbs and moves the middle ones into a menu on narrow screens.',
    },
    { id: 'go-deeper', title: 'As the path grows', description: 'The ink travels to the page you moved to, and leaves the old name behind as a link.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the links.' },
    { keys: ['Enter', 'Space'], does: 'Opens the menu of folded crumbs.' },
    { keys: ['Escape'], does: 'Closes that menu.' },
  ],
  accessibility: {
    handled: [
      'It is a named navigation landmark with an ordered list.',
      'The current page is marked, and separators are not read.',
      'Folded crumbs sit behind a named button.',
    ],
  },
  usage: {
    use: ['Pages nested two or more levels deep.'],
    avoid: ['Showing progress through steps. Use Stepper.'],
  },
  related: ['link', 'dropdown-menu', 'pagination'],
});
