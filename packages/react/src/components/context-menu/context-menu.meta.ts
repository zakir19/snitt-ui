import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Context menu',
  category: 'overlays',
  summary: 'A list of actions that opens on a right click or a long press.',
  aliases: ['Right-click menu', 'ContextualMenu'],
  anatomy: `<ContextMenu>
  <ContextMenuTrigger>Right click here</ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem>Rename</ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem variant="destructive">Delete</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>`,
  parts: [
    'ContextMenu',
    'ContextMenuTrigger',
    'ContextMenuContent',
    'ContextMenuItem',
    'ContextMenuLinkItem',
    'ContextMenuShortcut',
    'ContextMenuCheckboxItem',
    'ContextMenuRadioGroup',
    'ContextMenuRadioItem',
    'ContextMenuGroup',
    'ContextMenuLabel',
    'ContextMenuSeparator',
    'ContextMenuSub',
    'ContextMenuSubTrigger',
    'ContextMenuSubContent',
  ],
  motion:
    'The menu unfolds from the spot you pressed. On a touch screen the thing under your finger gives slightly while you hold.',
  examples: [
    {
      id: 'basic',
      title: 'With a visible button',
      description: 'The same actions sit behind a button, for people who do not know to right click.',
    },
    { id: 'settings', title: 'Settings and a submenu' },
  ],
  keyboard: [
    { keys: ['Shift', 'F10'], does: 'Opens the menu for the focused area and moves to the first row. The menu key does the same.' },
    { keys: ['ArrowDown', 'ArrowUp'], does: 'Moves between rows.' },
    { keys: ['ArrowRight', 'ArrowLeft'], does: 'Opens and closes a submenu. Mirrored in right-to-left languages.' },
    { keys: ['Escape'], does: 'Closes the menu and returns to the area.' },
  ],
  accessibility: {
    handled: ['Opens from the keyboard and by long press.', 'Focus returns to the area when it closes.'],
    yours: [
      'Never make it the only way to an action. Offer a button or a page with the same actions.',
      'Give the trigger an `aria-label` or visible text that says what it holds.',
    ],
  },
  usage: {
    use: ['Shortcuts to actions on a row, a file or a canvas that are also reachable another way.'],
    avoid: ['The only place for an action. Use Dropdown menu.', 'Ordinary text and links, where people expect the browser’s menu.'],
  },
  related: ['dropdown-menu', 'menubar'],
});
