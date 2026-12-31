import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Phone input',
  category: 'forms',
  summary: 'A phone number with its country, spaced while you type and handed to you in E.164 form.',
  aliases: ['Telephone input', 'Phone number field', 'International phone input', 'Country code picker'],
  anatomy: `<Field>
  <FieldLabel>Phone number</FieldLabel>
  <PhoneInput name="phone" defaultCountry="SE" />
  <FieldError />
</Field>`,
  parts: ['PhoneInput'],
  motion:
    'Paste or type a number with another country code and the country part comes loose, rolls to the new country and settles.',
  examples: [
    { id: 'basic', title: 'Basic' },
    {
      id: 'controlled',
      title: 'The value',
      description:
        'The value is in E.164 form. The field spaces numbers but does not verify them: check with your provider, or by sending a code, that a number exists.',
    },
    { id: 'form', title: 'In a form', description: 'Required, with the message under the field. A reset goes back to the start.' },
    { id: 'limited', title: 'A few countries', description: 'Offer only where you deliver, with the usual ones first.' },
    { id: 'states', title: 'Sizes and states' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves from the country button to the number.' },
    { keys: ['Enter', 'ArrowDown'], does: 'Opens the list of countries from its button.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves through the countries.' },
    { keys: ['Enter'], does: 'Chooses the country and moves on to the number.' },
    { keys: ['Escape'], does: 'Closes the list and returns to the button.' },
  ],
  accessibility: {
    handled: [
      'The country button says the country and its dialling code.',
      'Countries can be searched by name, two letter code or dialling code.',
      'A country picked up from the number is announced.',
      'The number field asks for a telephone keyboard and can be filled by the browser.',
    ],
    yours: ['Give it a `FieldLabel` or an `aria-label`.', 'Say in a hint what you use the number for.'],
  },
  usage: {
    use: ['A number that may come from another country.'],
    avoid: ['Numbers from one country only. An Input with `type="tel"` is enough.'],
  },
  related: ['input', 'combobox', 'field', 'input-group'],
});
