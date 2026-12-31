import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Date picker',
  category: 'dates',
  summary: 'A day or a range of days, typed into a field or picked from a calendar that unfolds from it.',
  aliases: ['Datepicker', 'Date range picker', 'Calendar popover'],
  anatomy: `<DatePicker />
<DateRangePicker />
<DatePickerButton />
<DateRangePickerButton />`,
  parts: ['DatePicker', 'DateRangePicker', 'DatePickerButton', 'DateRangePickerButton'],
  motion: 'The calendar unfolds from the field. The day you pick comes loose, and the date rises into the field behind it.',
  examples: [
    { id: 'basic', title: 'Basic' },
    { id: 'range', title: 'Range', description: 'Two fields cut from one block, with two months to pick from.' },
    { id: 'presets', title: 'Button with quick picks', description: 'For dashboards. The button says the period.' },
    { id: 'button', title: 'Button', description: 'When nobody needs to type the date.' },
    { id: 'limits', title: 'Limits and forms', description: 'The message says which days work.' },
  ],
  keyboard: [
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Changes the part of the date you are in.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves between the parts, or the days of the calendar.' },
    { keys: ['Enter', 'Space'], does: 'Opens the calendar from its button, and chooses a day in it.' },
    { keys: ['Escape'], does: 'Closes the calendar and returns to its button.' },
  ],
  accessibility: {
    handled: [
      'Every date can be typed, so the calendar is never the only way.',
      'The calendar button says which date is chosen.',
      'On a phone the calendar is a drawer with a title.',
      'Days outside `min` and `max` are explained in words under the calendar and in the field error.',
    ],
    yours: ['Label it with `Field`, or pass `aria-label`.', 'Show a `FieldError` so the reason is seen.'],
  },
  usage: {
    use: ['A date near today, or one that depends on the weekday.', 'The button form for filtering a dashboard.'],
    avoid: ['A birthday or a date from a document. Use Date field, which needs no calendar.'],
  },
  related: ['calendar', 'date-field', 'time-field'],
});
