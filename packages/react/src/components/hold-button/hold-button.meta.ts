import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Hold button',
  category: 'actions',
  summary: 'Confirms an action by being held down, or pressed twice.',
  aliases: ['HoldToConfirm', 'LongPressButton', 'PressAndHold', 'ConfirmButton'],
  anatomy: `<HoldButton onConfirm={deleteOrder} doneLabel="Order deleted">
  Hold to delete order
</HoldButton>`,
  parts: ['HoldButton'],
  motion:
    'A blade crosses the button while you hold, and runs back when you let go. At the end a piece breaks off with a tick on it.',
  examples: [
    { id: 'basic', title: 'Delete something', description: 'Hold until the blade has crossed. A short press asks for a second one.' },
    { id: 'variants', title: 'Variants' },
    { id: 'duration', title: 'Duration', description: 'Longer for things that are harder to undo.' },
  ],
  keyboard: [
    { keys: ['Space'], does: 'Hold to confirm. Or press twice.' },
    { keys: ['Enter'], does: 'Hold to confirm. Or press twice.' },
    { keys: ['Escape'], does: 'Lets go without confirming.' },
  ],
  accessibility: {
    handled: [
      'Holding is not required: two presses do the same, and so do two activations from a screen reader or voice control.',
      'The first press and the result are announced.',
    ],
    yours: ['Say what happens in the label, and give a `doneLabel` that says it happened.'],
  },
  usage: {
    use: ['A quick destructive action people do often enough that a dialog would be in the way.'],
    avoid: ['Something that cannot be undone and costs a lot. Use Alert dialog and say what will be lost.'],
  },
  related: ['button', 'alert-dialog'],
});
