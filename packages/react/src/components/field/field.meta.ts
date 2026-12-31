import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Field',
  category: 'forms',
  summary: 'Connects a control to its label, hint and error message.',
  aliases: ['FormField', 'FormItem', 'FormControl', 'Label', 'Fieldset'],
  anatomy: `<FieldGroup>
  <Field>
    <FieldLabel>Name</FieldLabel>
    <Input />
    <FieldDescription>As it is written on the card.</FieldDescription>
    <FieldError />
  </Field>
</FieldGroup>`,
  parts: ['Field', 'FieldLabel', 'FieldDescription', 'FieldError', 'FieldGroup', 'FieldSet', 'FieldLegend'],
  motion:
    'An error drops into place under its control, so you see what is new. Nothing else moves.',
  examples: [
    { id: 'basic', title: 'Basic' },
    {
      id: 'validation',
      title: 'Validation',
      description:
        'Inside a `Form`, the browser’s own rules run on submit, and again on every change after that. Match an error to a rule to write your own message.',
    },
    {
      id: 'custom-rule',
      title: 'Your own rule',
      description:
        'Return a message from `validate` to reject a value. It can be asynchronous, but submitting does not wait for the answer, so check again on the server.',
    },
    {
      id: 'horizontal',
      title: 'Horizontal',
      description: 'For settings pages. It stacks by itself when the group gets narrow.',
    },
  ],
  accessibility: {
    handled: [
      'The label, hint and error are connected to the control, and read out with it.',
      'The control is marked invalid only once it has been checked, not while someone is still typing the first time.',
    ],
    yours: ['Write errors that say how to fix the problem, not only that there is one.'],
  },
  related: ['form', 'input', 'checkbox', 'select'],
});
