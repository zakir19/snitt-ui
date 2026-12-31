import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Button',
  category: 'actions',
  summary: 'Runs an action, with loading, icon and link versions.',
  aliases: ['IconButton', 'LinkButton', 'ActionButton', 'CTA', 'Submit'],
  anatomy: `<Button>
  <ButtonIcon>
    <PlusIcon />
  </ButtonIcon>
  New order
</Button>`,
  parts: ['Button', 'ButtonIcon', 'LinkButton'],
  motion:
    'It gives the moment you press it and springs back when you let go. With its icon in a piece of its own, the cut between them opens under your finger. While it loads, the label or the icon makes way for a spinner without changing the width.',
  examples: [
    { id: 'variants', title: 'Variants', description: 'One `default` button per screen. The rest step back from it.' },
    { id: 'sizes', title: 'Sizes' },
    { id: 'icons', title: 'With an icon', description: '`ButtonIcon` cuts the icon from the button. While it loads, the spinner takes its place. An icon-only button needs an `aria-label` that says what it does.' },
    {
      id: 'loading',
      title: 'Loading',
      description: 'The button keeps its width and its focus, ignores extra presses and announces the wait.',
    },
    { id: 'link', title: 'As a link', description: 'When it goes somewhere, use `LinkButton`, so it can open in a new tab.' },
    { id: 'disabled', title: 'Disabled' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Activates the button.' },
    { keys: ['Space'], does: 'Activates the button when released.' },
  ],
  accessibility: {
    handled: [
      'While loading it is marked disabled but keeps focus, so a keyboard user is not sent back to the top of the page.',
      'On touch screens small sizes get a 44 pixel target without looking bigger.',
    ],
    yours: [
      'Give icon-only buttons an `aria-label`.',
      'Say what happens: “Delete order”, not “OK”.',
    ],
  },
  usage: {
    use: ['Something happens on this page: save, delete, open a dialog.'],
    avoid: ['Moving to another page. Use `LinkButton` or a link.'],
  },
  related: ['button-group', 'toggle', 'copy-button', 'spinner'],
});
