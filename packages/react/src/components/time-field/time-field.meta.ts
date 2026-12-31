import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Time field',
  category: 'dates',
  summary: 'A time of day typed part by part, and a picker with a list of times for booking.',
  aliases: ['Time input', 'Time picker', 'Time select'],
  anatomy: `<Field>
  <FieldLabel>Fitting</FieldLabel>
  <TimePicker min="10:00" max="18:00" step={30} />
</Field>`,
  parts: ['TimeField', 'TimePicker'],
  motion: 'The ink stretches from hour to minute as you type. The list unfolds from the field and folds back with your time.',
  examples: [
    { id: 'basic', title: 'Basic' },
    {
      id: 'booking',
      title: 'Booking a time',
      description: 'A list every half hour. Booked times are struck through and cannot be chosen.',
    },
    { id: 'clocks', title: '12 and 24 hours', description: 'The locale decides, and `hourCycle` overrules it.' },
    { id: 'states', title: 'Sizes and states' },
  ],
  keyboard: [
    { keys: ['0 to 9'], does: 'Types into the part, and moves on when it is full.' },
    { keys: ['ArrowUp'], does: 'Raises the part, or goes to the next allowed time on the minutes. In the list it goes up.' },
    { keys: ['ArrowDown'], does: 'Lowers the part, or goes to the allowed time before. In the list it goes down.' },
    { keys: ['ArrowLeft'], does: 'Goes to the part on the left.' },
    { keys: ['ArrowRight'], does: 'Goes to the part on the right.' },
    { keys: ['Tab'], does: 'Moves through the parts and the list button.' },
    { keys: ['Enter'], does: 'Sends the form, or chooses the time in the list.' },
    { keys: ['Escape'], does: 'Closes the list and returns to its button.' },
  ],
  accessibility: {
    handled: [
      'Each part is a spin button within a group named by the label.',
      'The list is a listbox in a dialog, opens at the chosen time and marks booked times as unavailable.',
      'Values are 24 hour text such as `14:30`, whatever the clock shows.',
    ],
    yours: ['Give it a `FieldLabel` or an `aria-label`.', 'Say which time zone a booked time is in.'],
  },
  usage: {
    use: ['`TimeField` for any time of day.', '`TimePicker` when there are set times to choose from.'],
    avoid: ['A length of time. Use Number field.'],
  },
  related: ['date-field', 'date-picker', 'listbox', 'popover'],
});
