import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Toast',
  category: 'feedback',
  summary: 'A short message about something that happened, in a stack that fans out when you point at it.',
  aliases: ['Sonner', 'Snackbar', 'Notification', 'Toaster'],
  anatomy: `<Toaster />

toast.success('Order saved')`,
  parts: ['Toaster'],
  motion:
    'Older ones peek out behind the newest. Point at them and they fan out into cut pieces. A promise goes from spinner to drawn tick in place.',
  examples: [
    { id: 'basic', title: 'After saving', description: 'Put one `Toaster` near the root, then call `toast` from anywhere.' },
    {
      id: 'undo',
      title: 'With an action',
      description: 'The action is its own piece at the end. A toast with one stays until someone deals with it.',
    },
    { id: 'promise', title: 'While something runs', description: 'One toast goes from a spinner to a drawn tick, or to the error.' },
    { id: 'types', title: 'Types', description: 'Errors stay until dismissed and interrupt screen readers.' },
    { id: 'position', title: 'Position', description: 'Six places. `start` and `end` follow the reading direction.' },
  ],
  keyboard: [
    { keys: ['F6'], does: 'Moves to the notifications, and back to where you were.' },
    { keys: ['Tab'], does: 'Moves through the toasts and their buttons.' },
    { keys: ['Escape'], does: 'Closes the toast that has focus.' },
  ],
  accessibility: {
    handled: [
      'Messages are announced without moving focus. Errors are announced at once.',
      'The clock stops while the pointer or focus is on the stack, and while the window is in the background.',
      'Closing a focused toast moves focus to the next one, or back to where you were.',
    ],
    yours: [
      'A toast is easy to miss. Offer the same action somewhere else on the page too.',
      'Keep the words short. Use an alert for something that must be read.',
    ],
  },
  usage: {
    use: ['Something finished and the person can carry on: saved, sent, archived.'],
    avoid: ['A field is wrong. Show the error on the field.', 'A decision is needed first. Use an alert dialog.'],
  },
  related: ['alert', 'banner', 'status-icon', 'alert-dialog'],
});
