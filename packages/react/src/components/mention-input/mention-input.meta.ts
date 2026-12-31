import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Mention input',
  category: 'forms',
  summary: 'A text box where @, # or / opens a list at the caret, and what you pick stays in one piece.',
  aliases: ['Mentions', 'Slash commands', 'At mention', 'Trigger menu', 'Autocomplete textarea'],
  anatomy: `<Field>
  <FieldLabel>Comment</FieldLabel>
  <MentionInput name="comment" triggers={[{ trigger: '@', label: 'People', items: people }]} />
</Field>`,
  parts: ['MentionInput', 'MentionHighlights', 'MentionList'],
  motion: 'Pick a name and its tint travels from the list into your sentence. Delete it and the tint folds away with the word.',
  examples: [
    { id: 'basic', title: 'Mention a colleague', description: 'Type @ and a name. Backspace removes the whole mention.' },
    { id: 'triggers', title: 'People, orders and commands', description: 'Each character has its own list. A command acts instead of staying in the text.' },
    { id: 'async', title: 'Fetched as you type', description: 'Return a promise. An older request is stopped when a new letter arrives.' },
    { id: 'form', title: 'In a form', description: 'The form gets the text with markers. `parseMentions` reads it on the server too.' },
    { id: 'custom', title: 'Your own text box', description: 'The hook holds the logic, for a composer of your own.' },
    { id: 'states', title: 'States' },
  ],
  keyboard: [
    { keys: ['ArrowDown'], does: 'Highlights the next row.' },
    { keys: ['ArrowUp'], does: 'Highlights the row before.' },
    { keys: ['Enter'], does: 'Picks the highlighted row.' },
    { keys: ['Tab'], does: 'Picks the highlighted row.' },
    { keys: ['Escape'], does: 'Closes the list and leaves the text.' },
    { keys: ['Backspace'], does: 'Right after a mention, removes all of it.' },
    { keys: ['Delete'], does: 'Right before a mention, removes all of it.' },
    { keys: ['ArrowLeft'], does: 'Steps over a mention in one move.' },
    { keys: ['ArrowRight'], does: 'Steps over a mention in one move.' },
  ],
  accessibility: {
    handled: [
      'It stays a real textarea, so spelling, dictation, undo and input methods work as usual.',
      'The number of results and each added mention are announced.',
      'Enter and Escape do nothing while someone composes text with an input method.',
    ],
    yours: ['Give it a visible label.', 'Say in a hint which characters open a list.'],
  },
  usage: {
    use: ['Comments, notes and messages that point at people or records.'],
    avoid: ['Picking several people in a form. Use Combobox or TagsInput.', 'Formatted text. Use an editor.'],
  },
  related: ['textarea', 'prompt-input', 'combobox', 'tags-input'],
});
