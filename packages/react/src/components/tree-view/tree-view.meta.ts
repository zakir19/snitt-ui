import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tree view',
  category: 'collections',
  summary: 'Things that nest, such as folders and files, to open, choose and move.',
  aliases: ['Tree', 'FileTree', 'TreeSelect', 'NavTree'],
  anatomy: `<TreeView aria-label="Shop files" selectionMode="single">
  <TreeItem value="invoices" label="Invoices">
    <TreeItem value="inv-1038" label="Invoice 1038.pdf" />
  </TreeItem>
</TreeView>`,
  parts: ['TreeView', 'TreeItem'],
  motion:
    'Open a branch and the chevron bends, its rows drop in and the rest step down. The ink follows the row you choose.',
  examples: [
    {
      id: 'files',
      title: 'A file browser',
      description: 'Rename with F2 or a double click. Move by dragging, or cut and paste.',
    },
    { id: 'checkboxes', title: 'Tick boxes', description: 'A branch ticks all of it, and shows when only part is ticked.' },
    { id: 'lazy', title: 'Children on demand' },
    { id: 'long', title: 'Thousands of rows', description: 'With `virtualized` only the rows in view are made.' },
  ],
  keyboard: [
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves to the row above or below.' },
    { keys: ['ArrowRight'], does: 'Opens a branch, then moves into it. Left and Right swap in right-to-left.' },
    { keys: ['ArrowLeft'], does: 'Closes a branch, or moves to the one it is in.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last row.' },
    { keys: ['Enter'], does: 'Chooses the row and opens or closes a branch.' },
    { keys: ['Space'], does: 'Chooses the row, or ticks it.' },
    { keys: ['*'], does: 'Opens every branch beside this one.' },
    { keys: ['F2'], does: 'Renames, when renaming is on.' },
    { keys: ['Control', 'X'], does: 'Cuts a row to move it. Command on a Mac.' },
    { keys: ['Control', 'V'], does: 'Puts it in the focused folder, or after the focused row.' },
    { keys: ['Control', 'A'], does: 'Ticks or clears everything.' },
    { keys: ['Escape'], does: 'Cancels a cut or a rename.' },
  ],
  accessibility: {
    handled: [
      'One tab stop. Each row says its level, place, and whether it is open, chosen or ticked.',
      'Typing the start of a name jumps to it.',
      'Focus stays in the tree when a branch closes or a row goes.',
    ],
    yours: [
      'Name the tree with `aria-label` or `aria-labelledby`.',
      'For people who cannot drag or use a keyboard, offer a button that moves the chosen row.',
    ],
  },
  usage: {
    use: ['Folders, categories and permissions that are really nested.'],
    avoid: ['Site navigation. Use Sidebar.', 'A flat list. Use Listbox.'],
  },
  related: ['cascader', 'sidebar', 'accordion'],
});
