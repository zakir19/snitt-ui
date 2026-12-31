import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Compare slider',
  category: 'data',
  summary: 'Lays two pictures or elements over each other with a cut you drag between them.',
  aliases: ['ImageComparison', 'BeforeAfter', 'CompareImage', 'Diff slider'],
  anatomy: `<CompareSlider>
  <CompareSliderBefore label="Before">
    <img src="before.jpg" alt="The jacket before repair" />
  </CompareSliderBefore>
  <CompareSliderAfter label="After">
    <img src="after.jpg" alt="The jacket after repair" />
  </CompareSliderAfter>
</CompareSlider>`,
  parts: ['CompareSlider', 'CompareSliderBefore', 'CompareSliderAfter'],
  motion: 'Press and the cut opens in your hand, then follows your finger exactly. Click elsewhere and it travels there.',
  examples: [
    { id: 'basic', title: 'Before and after' },
    { id: 'themes', title: 'Two elements', description: 'Anything can go on the two sides, not only pictures.' },
    { id: 'vertical', title: 'Vertical' },
  ],
  keyboard: [
    { keys: ['ArrowRight'], does: 'Shows more of the first one. Mirrored in right to left.' },
    { keys: ['ArrowLeft'], does: 'Shows less of the first one.' },
    { keys: ['ArrowDown'], does: 'Moves the cut down when vertical.' },
    { keys: ['PageUp'], does: 'Moves five steps at once. PageDown goes the other way.' },
    { keys: ['Home'], does: 'Hides the first one completely.' },
    { keys: ['End'], does: 'Shows the first one completely.' },
  ],
  accessibility: {
    handled: [
      'A native range input carries the position, so screen readers can move it.',
      'A click moves the cut, so dragging is never required.',
      'Both sides stay in the page for screen readers, whatever the cut hides.',
    ],
    yours: [
      'Write `alt` text for both pictures that says what differs.',
      'Keep buttons and links out of the two sides. A press moves the cut.',
    ],
  },
  related: ['slider', 'image', 'aspect-ratio'],
});
