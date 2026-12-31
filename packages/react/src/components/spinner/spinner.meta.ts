import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Spinner',
  category: 'feedback',
  summary: 'Shows that something is in progress when you cannot say how long it takes.',
  aliases: ['Loader', 'Loading', 'ActivityIndicator', 'CircularProgress'],
  anatomy: `<Spinner label="Loading orders" />`,
  parts: ['Spinner'],
  motion:
    'It turns while something is under way, and only then.',
  examples: [
    { id: 'basic', title: 'Basic' },
    {
      id: 'sizes',
      title: 'Sizes and colour',
      description: 'The spinner takes its size from a size class and its colour from the text colour.',
    },
  ],
  accessibility: {
    handled: [
      'It is a status region with the label as its text.',
      'With reduced motion on, the ring turns slowly instead of spinning.',
    ],
    yours: [
      'Say what is loading. Pass an empty label when the text beside it already does.',
      'Screen readers often stay silent about a region that appears with its text. Call `announce()` when the start matters.',
    ],
  },
  usage: {
    use: ['Waits of one to ten seconds inside a button, field or small panel.'],
    avoid: [
      'Waits you can measure. Use Progress, so people know how long is left.',
      'Whole pages of content. Use Skeleton, so the layout does not jump.',
    ],
  },
  related: ['progress', 'skeleton', 'button'],
});
