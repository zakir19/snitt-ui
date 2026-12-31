import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Progress circle',
  category: 'feedback',
  summary: 'A ring in two pieces that closes and draws a tick when the work is done.',
  aliases: ['CircularProgress', 'RingProgress', 'ProgressRing'],
  anatomy: `<ProgressCircle value={45} aria-label="Uploading">
  <ProgressValue />
</ProgressCircle>`,
  parts: ['ProgressCircle'],
  motion:
    'The ring closes as the work goes on. At the end it snaps shut and a tick is drawn.',
  examples: [
    { id: 'basic', title: 'An upload', description: 'The ring closes into a tick when it is done.' },
    { id: 'sizes', title: 'Sizes', description: 'Set the size with `className`. Leave the number out when it is small.' },
    { id: 'indeterminate', title: 'Length unknown' },
  ],
  accessibility: {
    handled: ['It is a progress bar to screen readers, and the start and end are announced.'],
    yours: ['Give it an `aria-label` that says what is running.'],
  },
  usage: {
    use: ['Progress in a tight space, such as a row or a button-sized spot.'],
    avoid: ['A long task that deserves a label. Use `Progress`.'],
  },
  related: ['progress', 'meter', 'spinner'],
});
