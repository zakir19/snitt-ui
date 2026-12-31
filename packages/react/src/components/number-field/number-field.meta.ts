import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Number field',
  category: 'forms',
  summary: 'An amount or a quantity that can be typed, stepped or dragged.',
  aliases: ['NumberInput', 'InputNumber', 'Stepper', 'QuantityInput', 'CurrencyInput'],
  anatomy: `<NumberField defaultValue={2} min={1}>
  <NumberFieldScrubArea>Quantity</NumberFieldScrubArea>
  <NumberFieldGroup>
    <NumberFieldDecrement />
    <NumberFieldInput />
    <NumberFieldIncrement />
  </NumberFieldGroup>
</NumberField>`,
  parts: [
    'NumberField',
    'NumberFieldGroup',
    'NumberFieldInput',
    'NumberFieldDecrement',
    'NumberFieldIncrement',
    'NumberFieldScrubArea',
  ],
  motion:
    'Press plus and the digits roll up, press minus and they roll down. At the limit the whole block gives a little and springs back.',
  examples: [
    { id: 'basic', title: 'Quantity', description: 'One line gives a complete field. Put it in a `Field` for its label.' },
    {
      id: 'format',
      title: 'Money, percent and units',
      description: '`format` takes the options of `Intl.NumberFormat`. The language comes from the locale provider.',
    },
    { id: 'scrub', title: 'Drag the label', description: 'For values people nudge by eye, such as a margin or a weight.' },
    { id: 'sizes', title: 'Sizes' },
    { id: 'states', title: 'States' },
  ],
  keyboard: [
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Takes one step up or down.' },
    { keys: ['Shift', 'ArrowUp'], does: 'Takes the large step, 10 unless you set `largeStep`.' },
    { keys: ['Alt', 'ArrowUp'], does: 'Takes the small step.' },
    { keys: ['Home', 'End'], does: 'Goes to the lowest or highest value, when `min` or `max` is set.' },
  ],
  accessibility: {
    handled: [
      'The value is a text input with a numeric keyboard on phones, so decimals and separators work in every language.',
      'The steppers have names. They are left out of the Tab order, because the arrow keys do the same.',
      'The mouse wheel does not change the value unless you turn on `allowWheelScrub`.',
    ],
    yours: ['Give it a label, with `Field` or `aria-label`.', 'Say what the limits are in the hint when they are not obvious.'],
  },
  usage: {
    use: ['Quantities, prices, percentages and measurements.'],
    avoid: ['Phone numbers, postcodes and card numbers. Those are text. Use Input.', 'A rough choice on a range. Use Slider.'],
  },
  related: ['field', 'input', 'slider'],
});
