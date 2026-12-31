import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Speed dial',
  category: 'actions',
  summary: 'One button that splits into a short stack of actions.',
  aliases: ['FloatingActionButton', 'FAB', 'ActionMenu', 'QuickActions'],
  anatomy: `<SpeedDial>
  <SpeedDialTrigger aria-label="Create" />
  <SpeedDialContent>
    <SpeedDialItem icon={<ShoppingBagIcon />}>New order</SpeedDialItem>
  </SpeedDialContent>
</SpeedDial>`,
  parts: ['SpeedDial', 'SpeedDialTrigger', 'SpeedDialContent', 'SpeedDialItem'],
  motion:
    'One button splits into a stack of actions, and closes up again.',
  examples: [
    { id: 'basic', title: 'Create something', description: 'Put it in a bottom corner with your own positioning classes.' },
    { id: 'down', title: 'Opening downwards' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space'], does: 'Opens the actions and focuses the first one, or runs the focused one.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves between actions.' },
    { keys: ['Escape'], does: 'Closes and returns focus to the button.' },
  ],
  accessibility: {
    handled: ['It is a menu, with its names always visible.', 'Opened from the keyboard, the actions are there at once.'],
    yours: ['Give the button an `aria-label` that says what the actions are about.'],
  },
  usage: {
    use: ['Two to five ways to create something, on a screen where the main content needs the room.'],
    avoid: ['More than five actions. Use Dropdown menu.', 'A single action. Use Button.'],
  },
  related: ['dropdown-menu', 'button', 'action-bar'],
});
