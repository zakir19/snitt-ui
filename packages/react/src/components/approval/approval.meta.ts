import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Approval',
  category: 'ai',
  summary: 'Asks before an agent acts, shows exactly what will happen, and keeps the receipt.',
  aliases: ['Confirmation', 'ApprovalCard', 'PermissionPrompt', 'HumanInTheLoop'],
  status: 'preview',
  anatomy: `<Approval title="Send the reminder" onDecision={respond}>
  <ApprovalDetails values={{ To: 'aksel@nordlund.example' }} />
  <ApprovalActions allowAlways />
</Approval>`,
  parts: ['Approval', 'ApprovalDetails', 'ApprovalActions'],
  motion: 'The request splits off the thread. Once you decide, it folds into one line that stays as the receipt.',
  examples: [
    { id: 'basic', title: 'Before an email goes out' },
    { id: 'destructive', title: 'Something that cannot be undone', description: 'With `destructive` the approve button has to be held.' },
    { id: 'receipt', title: 'Receipts', description: 'A saved conversation passes `defaultDecision`.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the checkbox, Deny and Approve. Nothing has focus to begin with.' },
    { keys: ['Enter'], does: 'Presses the focused button. In the reason field it denies.' },
    { keys: ['Escape'], does: 'Leaves the reason field without denying.' },
  ],
  accessibility: {
    handled: [
      'Focus never starts on a button, and moves to the receipt when the buttons go away.',
      'The decision is announced.',
      'Approved and denied differ in icon and words, not only colour.',
    ],
    yours: ['Say in the title what will happen. Put every value the action uses in the details.'],
  },
  usage: {
    use: ['A tool call in the state `approval-requested`.'],
    avoid: ['Confirming what a person just did themselves. Use Alert dialog.'],
  },
  related: ['tool-call', 'hold-button', 'alert-dialog'],
});
