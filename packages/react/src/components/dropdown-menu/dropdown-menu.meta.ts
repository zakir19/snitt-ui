import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Dropdown menu',
  category: 'overlays',
  summary: 'A list of actions or settings that opens from a button.',
  aliases: ['Menu', 'ActionMenu', 'MoreMenu', 'Dropdown', 'OverflowMenu'],
  anatomy: `<DropdownMenu>
  <DropdownMenuTrigger render={<Button>Actions</Button>} />
  <DropdownMenuContent>
    <DropdownMenuItem>Rename</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>`,
  parts: [
    'DropdownMenu',
    'DropdownMenuTrigger',
    'DropdownMenuContent',
    'DropdownMenuItem',
    'DropdownMenuLinkItem',
    'DropdownMenuShortcut',
    'DropdownMenuCheckboxItem',
    'DropdownMenuRadioGroup',
    'DropdownMenuRadioItem',
    'DropdownMenuGroup',
    'DropdownMenuLabel',
    'DropdownMenuSeparator',
    'DropdownMenuSub',
    'DropdownMenuSubTrigger',
    'DropdownMenuSubContent',
  ],
  motion:
    'The menu unfolds from the button and folds back into it. A highlight glides under the pointer and jumps under the arrow keys.',
  examples: [
    { id: 'basic', title: 'Basic' },
    { id: 'settings', title: 'Settings', description: 'Checkbox and radio rows keep the menu open, so several can be changed.' },
    { id: 'submenu', title: 'Submenu', description: 'One level is enough. Deeper menus are hard to follow with a pointer.' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space', 'ArrowDown'], does: 'Opens the menu and moves to the first row.' },
    { keys: ['ArrowDown', 'ArrowUp'], does: 'Moves between rows, and wraps around.' },
    { keys: ['ArrowRight', 'ArrowLeft'], does: 'Opens and closes a submenu. Mirrored in right-to-left languages.' },
    { keys: ['A to Z'], does: 'Jumps to the next row that starts with the letters you type.' },
    { keys: ['Escape'], does: 'Closes the menu and returns to the button.' },
  ],
  accessibility: {
    handled: [
      'The button says that it opens a menu, and whether it is open.',
      'The pointer can cut the corner on its way to a submenu without closing it.',
    ],
    yours: ['Use it for actions. Links around a site belong in Navigation menu, which reads as links.'],
  },
  usage: {
    use: ['Actions on one thing that do not fit as buttons.'],
    avoid: ['Choosing a value in a form. Use Select.', 'Site navigation. Use Navigation menu.'],
  },
  related: ['context-menu', 'menubar', 'select', 'command'],
});
