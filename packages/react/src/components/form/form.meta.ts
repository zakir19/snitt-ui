import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Form',
  category: 'forms',
  summary: 'Collects the values of its fields, shows errors beside them and handles submitting.',
  aliases: ['FormProvider', 'ErrorSummary', 'useForm', 'react-hook-form', 'zod'],
  anatomy: `<Form onFormSubmit={save}>
  <FormErrorSummary />
  <FieldGroup>
    <Field name="email">
      <FieldLabel>Email</FieldLabel>
      <Input type="email" required />
      <FieldError />
    </Field>
    <FormSubmit>Create account</FormSubmit>
  </FieldGroup>
</Form>`,
  parts: ['Form', 'FormSubmit', 'FormErrorSummary'],
  motion:
    'Submit with mistakes and a list of them opens. Fix one and its line leaves while the rest close up, until the box folds away.',
  examples: [
    {
      id: 'sign-up',
      title: 'Sign up',
      description: 'The browser’s rules run first. What only the server knows comes back in `errors`.',
    },
    {
      id: 'address',
      title: 'React form action',
      description: 'With `useActionState`. What was typed stays in the fields after the action runs.',
    },
    {
      id: 'invoice',
      title: 'With a schema',
      description: 'Pass any Standard Schema, such as a Zod or Valibot object. `onFormSubmit` gets what it returns.',
    },
  ],
  keyboard: [{ keys: ['Enter'], does: 'Sends the form from a text field.' }],
  accessibility: {
    handled: [
      'A failed submit focuses the first wrong field, which reads its own error.',
      'The number of fields to fix is announced, and each line of the summary moves focus to its field.',
      'While it is busy the submit button keeps focus and ignores presses, so nothing is sent twice.',
    ],
    yours: [
      'Give every field a `name` and a visible label.',
      'Check everything again on the server. What runs in the browser is a convenience.',
      'A field that can get a server message needs a `FieldError` without `match`.',
    ],
  },
  usage: {
    use: [
      'Forms sent as a whole.',
      'With React Hook Form or TanStack Form, keep their `<form>` and spread `fieldStateProps` on each `Field`.',
    ],
    avoid: ['Settings that save as soon as they change. Use the controls on their own.'],
  },
  related: ['field', 'input', 'stepper', 'button'],
});
