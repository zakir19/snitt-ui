import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Command',
  category: 'overlays',
  summary: 'A palette to search for anything and run it from the keyboard.',
  aliases: ['CommandPalette', 'CommandMenu', 'Spotlight', 'KBar', 'cmdk'],
  anatomy: `<CommandDialog trigger={<Button />}>
  <Command items={commands}>
    <CommandInput />
    <CommandList />
    <CommandEmpty />
    <CommandFooter />
  </Command>
</CommandDialog>`,
  parts: [
    'Command',
    'CommandInput',
    'CommandList',
    'CommandItem',
    'CommandGroup',
    'CommandEmpty',
    'CommandSeparator',
    'CommandShortcut',
    'CommandBody',
    'CommandPreview',
    'CommandFooter',
    'CommandDialog',
  ],
  motion:
    'Opened by keyboard it is simply there. Under the pointer the highlight slides from row to row, and a page you open slides in from the side.',
  examples: [
    { id: 'dialog', title: 'Open with a shortcut' },
    { id: 'inline', title: 'In the page', description: 'Without a dialog, with recent commands at the top.' },
    { id: 'pages', title: 'Pages inside pages', description: 'A row with its own `commands` opens a page. Backspace goes back.' },
    { id: 'async', title: 'Results from a server', description: 'Turn `filter` off, and pass `loading` while you wait.' },
    { id: 'preview', title: 'A closer look', description: '`CommandPreview` shows more about the highlighted row.' },
  ],
  keyboard: [
    { keys: ['mod', 'K'], does: 'Opens or closes the dialog from anywhere.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves the highlight.' },
    { keys: ['Enter'], does: 'Runs the highlighted command, or opens its page.' },
    { keys: ['Backspace'], does: 'Goes back a page when the field is empty.' },
    { keys: ['Escape'], does: 'Goes back a page, clears the search, then closes the dialog.' },
  ],
  accessibility: {
    handled: [
      'Focus stays in the search field and the highlighted row is announced from there.',
      'The number of results is announced as you type.',
      'Closing the dialog returns focus to where it was.',
    ],
    yours: ['Give the dialog a visible button too. Not everyone knows the shortcut, and phones have none.'],
  },
  usage: {
    use: ['Reaching many pages and actions without hunting through menus.'],
    avoid: ['Picking a value in a form. Use Combobox.', 'A handful of actions on one thing. Use Dropdown menu.'],
  },
  related: ['autocomplete', 'combobox', 'dialog', 'kbd', 'dropdown-menu'],
});
