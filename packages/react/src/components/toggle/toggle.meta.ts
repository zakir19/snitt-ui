import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Toggle',
  category: 'actions',
  summary: 'A button that is either on or off.',
  aliases: ['ToggleButton', 'PressedButton', 'FavoriteButton'],
  anatomy: `<Toggle aria-label="Pin order">
  <PinIcon />
</Toggle>`,
  parts: ['Toggle'],
  motion:
    'Off it is square, on it comes loose and rounds off as the ink lands.',
  examples: [
    { id: 'basic', title: 'On or off', description: 'The label stays the same in both states. The shape and colour say whether it is on.' },
    { id: 'variants', title: 'Variants' },
    { id: 'sizes', title: 'Sizes and icons', description: 'An icon-only toggle needs an `aria-label`.' },
    { id: 'controlled', title: 'Controlled' },
  ],
  keyboard: [{ keys: ['Space', 'Enter'], does: 'Turns it on or off.' }],
  accessibility: {
    handled: [
      'It reports itself as a button that is pressed or not.',
      'When on, it changes shape as well as colour, and takes the system highlight in forced colours.',
    ],
    yours: ['Keep the label the same in both states. Do not swap “Pin” for “Unpin”.'],
  },
  usage: {
    use: ['One setting that takes effect at once, such as bold, pin or mute.'],
    avoid: ['A setting in a form. Use Switch or Checkbox.', 'Several related options. Use Toggle group.'],
  },
  related: ['toggle-group', 'switch', 'button'],
});
