import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Color picker',
  category: 'forms',
  summary: 'Picks a colour by dragging, typing or choosing a swatch, in a popover or on the page.',
  aliases: ['Colour picker', 'Color input', 'Color swatch picker', 'Color area'],
  anatomy: `<Field>
  <FieldLabel>Label colour</FieldLabel>
  <ColorPicker name="color">
    <ColorPickerTrigger />
    <ColorPickerContent>
      <ColorPickerArea />
      <ColorPickerSliders />
      <ColorPickerInput />
      <ColorPickerSwatches colors={colors} />
    </ColorPickerContent>
  </ColorPicker>
</Field>`,
  parts: [
    'ColorPicker',
    'ColorPickerTrigger',
    'ColorPickerContent',
    'ColorPickerPanel',
    'ColorPickerArea',
    'ColorPickerSliders',
    'ColorPickerSlider',
    'ColorPickerEyeDropper',
    'ColorPickerInput',
    'ColorPickerSwatches',
    'ColorPickerContrast',
  ],
  motion:
    'Hold a handle and it swells so you can see what is under it, rising clear of your finger on a phone. Pick a swatch or type a value and the handles slide there.',
  examples: [
    { id: 'basic', title: 'Basic' },
    { id: 'contrast', title: 'Text colour', description: 'Says while you choose whether the colour can be read on its background.' },
    { id: 'alpha', title: 'See-through colours', description: 'With `alpha` there is a slider and a field for opacity.' },
    { id: 'inline', title: 'On the page', description: '`ColorPickerPanel` shows the picker without a popover, here writing OKLCH.' },
    { id: 'states', title: 'Sizes and states' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space'], does: 'Opens the picker from its button.' },
    { keys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], does: 'Moves the handle that has focus, or the choice among the swatches.' },
    { keys: ['PageUp', 'PageDown', 'Home', 'End'], does: 'Moves the handle in larger steps or to an end.' },
    { keys: ['Enter'], does: 'Applies what you typed in a field.' },
    { keys: ['Escape'], does: 'Takes back what you were typing, or closes the picker.' },
  ],
  accessibility: {
    handled: [
      'The square and the strips are sliders that say the colour by name.',
      'Every value can be typed, so nothing needs dragging.',
      'Swatches are radio buttons with a name each.',
      'The button says the field’s name and the colour it holds.',
    ],
    yours: ['Give it a `FieldLabel` or an `aria-label`.', 'Name your swatches when the colours have names people use.'],
  },
  usage: {
    use: ['Any colour is allowed, such as a shop’s brand colour or the colour of a tag.'],
    avoid: ['Choosing among a few product colours. Use Radio group or Choice card.'],
  },
  related: ['popover', 'slider', 'field', 'segmented-control'],
});
