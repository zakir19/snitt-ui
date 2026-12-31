import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Input group',
  category: 'forms',
  summary: 'An input with a unit, an icon or a button inside the same field.',
  aliases: ['InputAddon', 'InputWithAddon', 'TextFieldWithAdornment', 'InputAdornment'],
  anatomy: `<InputGroup>
  <InputGroupAddon>
    <InputGroupText>https://</InputGroupText>
  </InputGroupAddon>
  <InputGroupInput />
  <InputGroupAddon align="inline-end">
    <InputGroupButton>Copy</InputGroupButton>
  </InputGroupAddon>
</InputGroup>`,
  parts: ['InputGroup', 'InputGroupInput', 'InputGroupTextarea', 'InputGroupAddon', 'InputGroupButton', 'InputGroupText'],
  motion:
    'While you type, a slab slides in under the fixed text, so you can see which part is yours.',
  examples: [
    { id: 'basic', title: 'Prefix and unit', description: 'Text addons come loose from the typing area while you type.' },
    { id: 'icons', title: 'Icons and buttons' },
    { id: 'textarea', title: 'Message with a toolbar', description: 'Block addons sit above or below. The text area grows as you write.' },
    { id: 'states', title: 'Sizes and states' },
  ],
  keyboard: [{ keys: ['Tab'], does: 'Moves through the input and the buttons in the order they are written.' }],
  accessibility: {
    handled: [
      'There is one focus ring, around the whole field. Buttons inside show their own.',
      'Pressing anywhere on an addon moves focus to the input.',
    ],
    yours: [
      'Label the input. A prefix such as `https://` is not a label.',
      'Name icon-only buttons with `aria-label`.',
      'If a unit matters to the answer, say it in the label or hint too.',
    ],
  },
  usage: {
    avoid: ['A search box. Use Search field.', 'An amount that is stepped up and down. Use Number field.'],
  },
  related: ['input', 'field', 'search-field', 'number-field'],
});
