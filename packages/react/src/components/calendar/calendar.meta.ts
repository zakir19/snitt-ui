import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Calendar',
  category: 'dates',
  summary: 'A month grid for choosing a day, several days or a range.',
  aliases: ['RangeCalendar', 'Month picker', 'Date grid', 'DayPicker'],
  anatomy: `<Calendar
  mode="range"
  aria-label="Stay"
  value={stay}
  onValueChange={setStay}
/>`,
  parts: ['Calendar'],
  motion:
    'The month slides the way time goes. A day you pick comes loose, and a range grows into one bar under your pointer.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'One day. Press the month to jump to another month or year.' },
    {
      id: 'range',
      title: 'Range',
      description: 'Press the first day and the last, or drag between them. Two months sit side by side.',
    },
    { id: 'presets', title: 'Quick picks', description: 'For choices people make often.' },
    {
      id: 'prices',
      title: 'Prices and taken days',
      description: 'Show a little something under each day, and mark the days that cannot be chosen.',
    },
    { id: 'multiple', title: 'Several days' },
    {
      id: 'locale',
      title: 'Week numbers and other calendars',
      description: 'The locale decides the first day of the week, the names and the calendar system.',
    },
  ],
  keyboard: [
    { keys: ['ArrowLeft'], does: 'Moves to the day before.' },
    { keys: ['ArrowRight'], does: 'Moves to the day after.' },
    { keys: ['ArrowUp'], does: 'Moves to the same weekday a week before.' },
    { keys: ['ArrowDown'], does: 'Moves to the same weekday a week after.' },
    { keys: ['Enter'], does: 'Chooses the day. In a range, the first and then the last.' },
    { keys: ['Space'], does: 'Chooses the day.' },
    { keys: ['PageUp'], does: 'Goes back a month.' },
    { keys: ['PageDown'], does: 'Goes forward a month.' },
    { keys: ['Shift', 'PageUp'], does: 'Goes back a year.' },
    { keys: ['Shift', 'PageDown'], does: 'Goes forward a year.' },
    { keys: ['Home'], does: 'Moves to the first day of the month.' },
    { keys: ['End'], does: 'Moves to the last day of the month.' },
    { keys: ['Escape'], does: 'Closes the month and year list, or drops a half made range.' },
  ],
  accessibility: {
    handled: [
      'Each day is read with its whole date, and whether it is today or chosen.',
      'Moving to another month is announced.',
      'A chosen day changes shape as well as colour.',
    ],
    yours: ['Give it a name with `aria-label`.', 'Say why days are unavailable in text nearby.'],
  },
  usage: {
    use: ['The days around the chosen one matter, such as booking or planning.'],
    avoid: ['A date people know by heart, such as a birthday. Use a date field, which they can type in.'],
  },
  related: ['date-picker', 'date-field', 'popover'],
});
