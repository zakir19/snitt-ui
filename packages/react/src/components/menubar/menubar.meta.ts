import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Menubar',
  category: 'navigation',
  summary: 'The row of File, Edit and View menus at the top of an application.',
  aliases: ['AppMenu', 'MenuStrip'],
  anatomy: `<Menubar aria-label="Catalogue">
  <MenubarMenu>
    <MenubarTrigger>File</MenubarTrigger>
    <MenubarContent>
      <MenubarItem>New product</MenubarItem>
    </MenubarContent>
  </MenubarMenu>
</Menubar>`,
  parts: [
    'Menubar',
    'MenubarMenu',
    'MenubarTrigger',
    'MenubarContent',
    'MenubarItem',
    'MenubarLinkItem',
    'MenubarShortcut',
    'MenubarCheckboxItem',
    'MenubarRadioGroup',
    'MenubarRadioItem',
    'MenubarGroup',
    'MenubarLabel',
    'MenubarSeparator',
    'MenubarSub',
    'MenubarSubTrigger',
    'MenubarSubContent',
  ],
  motion:
    'The filled piece runs to whichever menu is open, and turns each word it crosses. Once one menu is open, the others switch at once.',
  examples: [
    { id: 'basic', title: 'File, Edit, View' },
    { id: 'settings', title: 'View settings', description: 'Checkbox and radio rows keep the menu open.' },
    { id: 'submenu', title: 'Submenu and disabled menu' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into the menubar, to one menu name, and out again.' },
    { keys: ['ArrowRight', 'ArrowLeft'], does: 'Moves to the next menu. With a menu open, it opens that one.' },
    { keys: ['Enter', 'Space', 'ArrowDown'], does: 'Opens the menu and moves to the first row.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last menu or row.' },
    { keys: ['Escape'], does: 'Closes the menu and returns to its name in the bar.' },
  ],
  accessibility: {
    handled: ['It has the menubar role, one tab stop, and arrow keys that follow the reading direction.'],
    yours: [
      'Name the menubar with `aria-label`.',
      'Use it for application commands. For links around a site use Navigation menu.',
    ],
  },
  usage: {
    use: ['Desktop style applications with many commands, such as an editor or a catalogue tool.'],
    avoid: ['Website navigation.', 'Phones. There is no room, so offer a menu button instead.'],
  },
  related: ['dropdown-menu', 'toolbar', 'navigation-menu'],
});
