import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Copy button',
  category: 'actions',
  summary: 'Copies a value to the clipboard and says whether it worked.',
  aliases: ['Clipboard', 'CopyToClipboard', 'CopyField', 'CopyInput', 'Snippet'],
  anatomy: `<CopyButton value="NL-1042" />
<CopyField value="https://nordlund.example/r/8f2k" />`,
  parts: ['CopyButton', 'CopyField'],
  motion:
    'The two sheets make way for a drawn tick, and the word changes by moving the letters both have. In a field, a stroke runs across what was copied.',
  examples: [
    { id: 'basic', title: 'Copy a value' },
    { id: 'icon', title: 'Icon only', description: 'The `icon` sizes show no text. The name stays on the button.' },
    { id: 'field', title: 'A field with a copy part' },
    { id: 'secret', title: 'A secret value', description: 'Dots on screen, the real value on the clipboard.' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space'], does: 'Copies the value.' },
    { keys: ['Tab'], does: 'In a field, moves from the value to the buttons. The value is selected when it gets focus.' },
  ],
  accessibility: {
    handled: [
      'Success and failure are announced.',
      'When the browser refuses, the field reveals and selects the value so it can be copied by hand.',
    ],
    yours: ['Give an icon-only button an `aria-label` that names the value, such as “Copy order number”.'],
  },
  usage: {
    use: ['Order numbers, links, keys and other values people paste somewhere else.'],
    avoid: ['Long passages of text people should select for themselves.'],
  },
  related: ['button', 'input-group', 'button-group'],
});
