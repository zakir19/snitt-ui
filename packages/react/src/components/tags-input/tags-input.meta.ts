import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tags input',
  category: 'forms',
  summary: 'Words and short phrases typed one after another, each a tag that can be edited or removed.',
  aliases: ['TagInput', 'ChipsInput', 'MultiInput', 'TokenField'],
  anatomy: `<TagsInput aria-label="Tags" defaultValue={['wool']} />`,
  parts: ['TagsInput'],
  motion: 'Press Enter and the word you typed is cut into a tag where it stands. Remove one and the rest close up.',
  examples: [
    { id: 'basic', title: 'In a field', description: 'Enter or a comma adds a tag. Each tag goes into the form under the field’s name.' },
    { id: 'suggestions', title: 'With suggestions', description: 'Offer the words people already use. They can still type a new one.' },
    { id: 'emails', title: 'Checked and limited', description: 'Say how to fix a tag that will not do. Pasting a list splits it.' },
    { id: 'states', title: 'Read-only and disabled' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Adds what you typed. On a tag, edits it.' },
    { keys: ['Backspace'], does: 'In an empty field, selects the last tag. On a tag, removes it.' },
    { keys: ['ArrowLeft'], does: 'From the start of the field, moves to the tags.' },
    { keys: ['ArrowRight'], does: 'Moves to the next tag, then back to the field.' },
    { keys: ['Delete'], does: 'Removes the focused tag.' },
    { keys: ['Home'], does: 'Moves to the first tag.' },
    { keys: ['Escape'], does: 'Leaves the tags, or cancels an edit.' },
  ],
  accessibility: {
    handled: [
      'Adding, removing and refused duplicates are announced.',
      'Focus moves to a neighbouring tag or the field when a tag is removed.',
      'Enter and comma are ignored while an input method is composing.',
    ],
    yours: ['Give it a label, with `Field` or `aria-label`.'],
  },
  usage: {
    use: ['A free list of short values: tags, email addresses, sizes.'],
    avoid: ['Picking from a fixed list. Use `Combobox` with `multiple`.'],
  },
  related: ['combobox', 'tag-group', 'autocomplete'],
});
