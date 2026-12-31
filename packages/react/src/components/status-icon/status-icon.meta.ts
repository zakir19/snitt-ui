import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Status icon',
  category: 'feedback',
  summary: 'One icon for the whole life of a task: waiting, running, done or failed.',
  aliases: ['TaskStatus', 'StateIcon', 'AnimatedCheck', 'SuccessIcon'],
  anatomy: `<StatusIcon status="pending" label="Uploading" />`,
  parts: ['StatusIcon'],
  motion:
    'The spinner closes into a circle and a tick or a cross is drawn in it.',
  examples: [
    { id: 'basic', title: 'From running to done', description: 'Change `status` and it draws its way to the new state.' },
    { id: 'states', title: 'All states' },
  ],
  accessibility: {
    handled: ['Every state has its own shape, so none of them depends on colour.'],
    yours: ['Say the state in text next to the icon, or pass a `label`.'],
  },
  related: ['spinner', 'toast', 'stepper'],
});
