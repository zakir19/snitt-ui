import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Alert dialog',
  category: 'overlays',
  summary: 'A question the person has to answer before something that cannot be undone.',
  aliases: ['ConfirmDialog', 'Confirm', 'ConfirmationModal', 'ConfirmPopover'],
  anatomy: `<AlertDialog>
  <AlertDialogTrigger render={<Button variant="destructive-soft">Delete</Button>} />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Delete invoice 1042?</AlertDialogTitle>
      <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Keep it</AlertDialogCancel>
      <AlertDialogAction variant="destructive">Delete invoice</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>`,
  parts: [
    'AlertDialog',
    'AlertDialogTrigger',
    'AlertDialogContent',
    'AlertDialogHeader',
    'AlertDialogTitle',
    'AlertDialogDescription',
    'AlertDialogFooter',
    'AlertDialogCancel',
    'AlertDialogAction',
    'ConfirmProvider',
  ],
  motion:
    'The window grows out of the button that asked. Click beside it and it bumps, and the safe choice comes loose to show you the way out.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Focus starts on the safe choice. A click beside the window does not close it.' },
    {
      id: 'async',
      title: 'Waiting for the server',
      description: 'Return a promise from the action. The dialog stays open until it settles, and shows when it failed.',
    },
    {
      id: 'confirm',
      title: 'From a function',
      description: 'Call `confirm()` from anywhere and await the answer. It needs one `ConfirmProvider`.',
    },
  ],
  keyboard: [
    { keys: ['Escape'], does: 'Cancels, unless the action is still running.' },
    { keys: ['Enter'], does: 'Presses the focused button. On opening that is the safe one.' },
    { keys: ['Tab'], does: 'Moves between the two buttons.' },
  ],
  accessibility: {
    handled: [
      'It is read as an alert dialog, with the title and description.',
      'Focus starts on Cancel, so Enter cannot destroy anything by accident.',
      'A click outside does not close it.',
      'A failed action is read out.',
    ],
    yours: ['Name the thing in the title and repeat the verb on the button, such as “Delete invoice”.'],
  },
  usage: {
    use: ['Deleting, sending, charging: anything that cannot be taken back.'],
    avoid: ['Actions that can be undone. Do them at once and offer undo in a toast.', 'Forms. Use Dialog.'],
  },
  related: ['dialog', 'drawer', 'toast'],
});
