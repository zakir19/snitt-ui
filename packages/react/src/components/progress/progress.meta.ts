import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Progress',
  category: 'feedback',
  summary: 'A bar for work under way, in two pieces that join when it is done.',
  aliases: ['ProgressBar', 'LinearProgress', 'LoadingBar'],
  anatomy: `<Progress value={45}>
  <ProgressLabel>Importing products</ProgressLabel>
  <ProgressValue />
</Progress>`,
  parts: ['Progress', 'ProgressLabel', 'ProgressValue'],
  motion:
    'The filled piece and the rest have a cut between them that moves along. When it is done, the two meet and the bar swells once.',
  examples: [
    { id: 'basic', title: 'An upload', description: 'The cut closes and the bar turns green when it is done.' },
    { id: 'indeterminate', title: 'Length unknown', description: 'Leave `value` out until you know how much there is.' },
    { id: 'segments', title: 'In steps', description: 'One piece for each step, joined when all are done.' },
  ],
  accessibility: {
    handled: [
      'The value is exposed as a progress bar, and the start and end are announced, not every step.',
      'With reduced motion the moving piece becomes a slow fade.',
    ],
    yours: ['Give it a `ProgressLabel` or an `aria-label` that says what is running.'],
  },
  usage: {
    use: ['Work with a start and an end: an upload, an import, a checkout step.'],
    avoid: ['A measured amount, such as storage used. Use a meter.', 'A short wait. Use a spinner.'],
  },
  related: ['progress-circle', 'meter', 'spinner'],
});
