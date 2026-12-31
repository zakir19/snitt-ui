import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Action bar',
  category: 'actions',
  summary: 'A bar of actions that appears while rows are selected.',
  aliases: ['BulkActions', 'SelectionToolbar', 'FloatingToolbar', 'SelectionBar'],
  anatomy: `<ActionBar count={selected.length} onClear={() => setSelected([])}>
  <ActionBarCount />
  <ActionBarButton>Export</ActionBarButton>
</ActionBar>`,
  parts: ['ActionBar', 'ActionBarCount', 'ActionBarButton'],
  motion:
    'Select something and the pieces of the bar rise one after another and close up into one block. The count rolls as you select more.',
  examples: [
    { id: 'basic', title: 'Selected rows', description: 'Tick a row. Put the bar right after the list so it sticks to its bottom.' },
    { id: 'icons', title: 'Small screens', description: 'Icons alone keep the block narrow. Each needs an `aria-label`.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves from the list into the bar.' },
    { keys: ['Escape'], does: 'Clears the selection.' },
  ],
  accessibility: {
    handled: [
      'The number selected is announced, and focus stays where it was.',
      'If focus is in the bar when it leaves, it goes back to where it came from.',
      'The page keeps room below focused content, so the bar does not cover it.',
    ],
    yours: ['Confirm deleting with an Alert dialog, or offer undo.'],
  },
  usage: {
    use: ['Acting on several rows, files or products at once.'],
    avoid: ['Actions that are always there. Use Toolbar.', 'A single row’s actions. Use Dropdown menu.'],
  },
  related: ['table', 'checkbox', 'toolbar'],
});
