import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Alert',
  category: 'feedback',
  summary: 'A message that stays in the page, with a tone, an icon and something to do about it.',
  aliases: ['Callout', 'Notice', 'InlineAlert', 'MessageBar'],
  anatomy: `<Alert tone="warning">
  <AlertTitle>Stock is low</AlertTitle>
  <AlertDescription>Only 2 jackets are left.</AlertDescription>
  <AlertAction />
  <AlertClose />
</Alert>`,
  parts: ['Alert', 'AlertTitle', 'AlertDescription', 'AlertAction', 'AlertClose'],
  motion:
    'One that appears later opens its own space and unfolds out of its icon. Dismiss it and it folds away into the corner where the button is.',
  examples: [
    { id: 'basic', title: 'Something to know', description: 'Quiet, in the page, next to what it is about.' },
    { id: 'tones', title: 'Tones', description: 'Every tone has its own icon, so none depends on colour.' },
    { id: 'action', title: 'With an action' },
    { id: 'appearing', title: 'Appearing later', description: 'Switch `open` and it makes its own space and is read out.' },
  ],
  accessibility: {
    handled: [
      'When it opens later, its words are read out without moving focus. Destructive ones interrupt.',
      'Dismissing it from the keyboard moves focus to the next control on the page.',
    ],
    yours: [
      'A `gap` around an alert that comes and goes appears all at once. Space its neighbour with a margin instead.',
      'If you add the alert to the page only when something happens, give it `role="alert"`, or keep it in the tree and switch `open`.',
    ],
  },
  usage: {
    use: ['Something about this page or form that should stay visible until dealt with.'],
    avoid: ['A passing confirmation. Use a toast.', 'A decision that blocks the work. Use an alert dialog.'],
  },
  related: ['banner', 'toast', 'alert-dialog', 'field'],
});
