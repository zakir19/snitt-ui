import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Relative time',
  category: 'dates',
  summary: 'Writes a moment as “3 minutes ago”, keeps it up to date and shows the full date on hover.',
  aliases: ['Time ago', 'Timestamp', 'RelativeTimeFormat'],
  anatomy: `<RelativeTime date="2026-06-10T14:30:00Z" />`,
  parts: ['RelativeTime'],
  motion: 'The words change the moment they are due. Point at them and the full date grows out of them.',
  examples: [
    { id: 'basic', title: 'Basic' },
    { id: 'activity', title: 'In a list', description: 'Past and future, all kept up to date by one timer.' },
    { id: 'formats', title: 'Lengths and languages' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Reaches the time and shows the full date.' },
    { keys: ['Escape'], does: 'Hides the full date.' },
  ],
  accessibility: {
    handled: [
      'A real `<time>` element with the moment in `datetime`.',
      'The full date is the description of the focused element, and shows on focus as well as hover.',
      'Updates are silent. Nothing is announced while you read.',
    ],
    yours: ['Turn `tooltip` off inside a link or button, and give the date another way.'],
  },
  usage: {
    use: ['Comments, activity and saved states, where how long ago matters more than the date.'],
    avoid: ['Invoices, deadlines and anything that is printed. Write the date.'],
  },
  related: ['countdown', 'tooltip'],
});
