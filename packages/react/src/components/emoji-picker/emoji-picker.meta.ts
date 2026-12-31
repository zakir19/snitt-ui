import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Emoji picker',
  category: 'selection',
  summary: 'Search, groups, skin tones and recently used emoji in a grid you can walk with the keyboard.',
  aliases: ['EmojiSelector', 'ReactionPicker'],
  anatomy: `<EmojiPicker onEmojiSelect={add}>
  <EmojiPickerSearch />
  <EmojiPickerGroups />
  <EmojiPickerList />
  <EmojiPickerFooter />
</EmojiPicker>`,
  parts: [
    'EmojiPicker',
    'EmojiPickerSearch',
    'EmojiPickerGroups',
    'EmojiPickerList',
    'EmojiPickerFooter',
    'EmojiPickerSkinTone',
  ],
  motion:
    'The ink marker slides along the groups as you scroll, the highlight follows your pointer, and an emoji gives under your finger. Skin tones unfold from the hand.',
  examples: [
    { id: 'basic', title: 'Picker' },
    { id: 'popover', title: 'Behind a button', description: 'Put it in a Popover to add an emoji to a message.' },
    { id: 'custom', title: 'Your own set', description: 'Pass `data` for the full Unicode list, or a short one of your own.' },
  ],
  keyboard: [
    { keys: ['ArrowDown'], does: 'Goes from the search field into the grid, then down a row.' },
    { keys: ['ArrowUp'], does: 'Up a row. From the top row it goes back to search.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'One emoji back or on. Mirrored in right to left.' },
    { keys: ['Home', 'End'], does: 'Start or end of the row. With Control, of the whole grid.' },
    { keys: ['PageUp', 'PageDown'], does: 'Five rows at once.' },
    { keys: ['Enter'], does: 'Picks the emoji. In the search field, the first result.' },
    { keys: ['Escape'], does: 'Empties the search field.' },
  ],
  accessibility: {
    handled: [
      'The emoji are a grid with one tab stop, each named.',
      'The number of search results is announced.',
    ],
    yours: ['Say what the picked emoji was added to if it is not visible.'],
  },
  usage: {
    use: ['Adding an emoji to a message, a reaction or a name.'],
    avoid: ['A handful of fixed reactions. Use a toggle group.'],
  },
  related: ['popover', 'toggle-group', 'prompt-input'],
});
