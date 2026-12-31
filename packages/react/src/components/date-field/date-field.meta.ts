import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Date field',
  category: 'dates',
  summary: 'A date, or a date and time, typed part by part in the order the reader’s language writes it.',
  aliases: ['Date input', 'Segmented date input', 'DateTime field', 'DateTimePicker'],
  anatomy: `<Field>
  <FieldLabel>Delivery date</FieldLabel>
  <DateField name="delivery" />
  <FieldError />
</Field>`,
  parts: ['DateField'],
  motion: 'Type a part and the ink stretches on to the next one. It goes wherever you go.',
  examples: [
    { id: 'basic', title: 'Basic' },
    { id: 'validation', title: 'In a form', description: 'Required, a range and a closed day, with the message under the field.' },
    { id: 'date-time', title: 'Date and time', description: 'With `granularity="minute"` the value is a local date and time.' },
    { id: 'languages', title: 'Languages', description: 'The order of the parts and the signs between them follow the locale.' },
    { id: 'states', title: 'Sizes and states' },
  ],
  keyboard: [
    { keys: ['0 to 9'], does: 'Types into the part, and moves on when it is full.' },
    { keys: ['ArrowUp'], does: 'Raises the part by one.' },
    { keys: ['ArrowDown'], does: 'Lowers the part by one.' },
    { keys: ['ArrowLeft'], does: 'Goes to the part on the left.' },
    { keys: ['ArrowRight'], does: 'Goes to the part on the right.' },
    { keys: ['Backspace'], does: 'Erases the last digit, then goes back a part.' },
    { keys: ['Tab'], does: 'Moves through the parts and on to the next control.' },
    { keys: ['Enter'], does: 'Sends the form.' },
  ],
  accessibility: {
    handled: [
      'Each part is a spin button named after what it holds, within a group named by the label.',
      'The label focuses the first part, and the hint and error are read with it.',
      'Values are ISO text, so a time zone cannot move the day.',
    ],
    yours: ['Give it a `FieldLabel` or an `aria-label`.', 'Say in the hint which dates are allowed.'],
  },
  usage: {
    use: ['A date someone knows by heart or reads off a paper, such as a birthday or an invoice date.'],
    avoid: ['Picking a day by looking at a month. Use Date picker.'],
  },
  related: ['time-field', 'date-picker', 'calendar', 'field'],
});
