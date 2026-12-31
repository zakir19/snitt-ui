import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Slider',
  category: 'forms',
  summary: 'Picks a number, or a range, by dragging along a track.',
  aliases: ['RangeSlider', 'Range', 'RangeInput'],
  anatomy: `<Slider defaultValue={40}>
  <SliderLabel>Volume</SliderLabel>
  <SliderValue />
</Slider>`,
  parts: ['Slider', 'SliderLabel', 'SliderValue'],
  motion:
    'The track is cut at the thumb, and the gap opens while you hold it. Press anywhere on the track and the thumb glides there.',
  examples: [
    { id: 'basic', title: 'One value', description: 'Put `SliderLabel` and `SliderValue` inside to name it and show the number.' },
    { id: 'range', title: 'Range', description: 'Give it two values. `minStepsBetweenValues` keeps the thumbs apart.' },
    { id: 'marks', title: 'Marks', description: 'Dots on the track change colour exactly where the cut passes them.' },
    { id: 'bubble', title: 'Value bubble', description: 'For when the number is not written anywhere else.' },
    { id: 'vertical', title: 'Vertical' },
  ],
  keyboard: [
    { keys: ['ArrowRight', 'ArrowUp'], does: 'One step up. Left and Down go down. Right to left swaps Left and Right.' },
    { keys: ['Shift', 'ArrowUp'], does: 'The large step.' },
    { keys: ['PageUp', 'PageDown'], does: 'The large step.' },
    { keys: ['Home', 'End'], does: 'The lowest or highest value this thumb can reach.' },
    { keys: ['Tab'], does: 'Moves to the next thumb.' },
  ],
  accessibility: {
    handled: [
      'Each thumb is a native range input, so screen readers on phones can adjust it.',
      'Pressing anywhere on the track moves the nearest thumb, so dragging is never required.',
      'The touch target is 44 pixels tall on touch screens, much larger than the blade you see.',
    ],
    yours: [
      'Give it a name with `SliderLabel`, `aria-label` or `thumbLabels`.',
      'Use `getValueText` when the number alone means nothing, such as a delivery speed.',
    ],
  },
  usage: {
    use: ['A rough choice where the position says as much as the number: volume, price range, zoom.'],
    avoid: ['An exact amount. Use Number field.', 'A handful of named choices. Use Segmented control or Radio group.'],
  },
  related: ['number-field', 'meter', 'progress'],
});
