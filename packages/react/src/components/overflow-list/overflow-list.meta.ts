import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Overflow list',
  category: 'layout',
  summary: 'A row that shows what fits and puts the rest in a menu.',
  aliases: ['OverflowMenu', 'PriorityNav', 'CollapsibleList', 'MoreMenu'],
  anatomy: `<OverflowList>
  <OverflowListItem menu={<DropdownMenuItem>Print</DropdownMenuItem>}>
    <Button>Print</Button>
  </OverflowListItem>
</OverflowList>`,
  parts: ['OverflowList', 'OverflowListItem', 'OverflowListCount'],
  motion:
    'Make the row narrower and the menu button slides along as it takes items in, its number rolling. Give room back and they grow into place.',
  examples: [
    { id: 'actions', title: 'Buttons that fold away' },
    { id: 'tags', title: 'Tags with a count' },
    { id: 'trail', title: 'A trail of pages', description: 'With `collapse="middle"` the first and last stay.' },
    { id: 'people', title: 'People' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Goes through the items in view, then the menu button.' },
    { keys: ['Enter'], does: 'Opens the menu.' },
  ],
  accessibility: {
    handled: [
      'Items in the menu are hidden from screen readers and Tab, so nothing is there twice.',
      'The menu button says how many it holds.',
      'Focus moves to the menu button when the focused item folds away.',
    ],
    yours: ['Give each item with a control its own menu row, with the same action.'],
  },
  usage: {
    use: ['Toolbars, tags, avatars and trails that have to stay on one line.'],
    avoid: ['Things people must see all of. Let them wrap.'],
  },
  related: ['toolbar', 'breadcrumb', 'dropdown-menu'],
});
