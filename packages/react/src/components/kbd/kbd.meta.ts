import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Kbd',
  category: 'data',
  summary: 'Shows which keys to press, with the names on the reader’s own keyboard.',
  aliases: ['Keyboard', 'Shortcut', 'Hotkey', 'KeyCap'],
  anatomy: `<Kbd keys="mod+k" />`,
  parts: ['Kbd'],
  motion:
    'It keeps still.',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      description: '`mod` becomes Command on Apple devices and Control everywhere else.',
    },
    { id: 'in-text', title: 'In a sentence' },
  ],
  accessibility: {
    handled: ['Keys are marked up as keyboard input.'],
    yours: ['Showing a shortcut does not make it work. Wire it up with `useHotkey`.'],
  },
  related: ['command', 'dropdown-menu', 'tooltip'],
});
