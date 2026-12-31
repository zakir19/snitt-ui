import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormErrorSummary, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { useState } from 'react';

export default function FormSignUp() {
  const [errors, setErrors] = useState<FormErrors>({});
  const [done, setDone] = useState('');
  return (
    <Form
      className="w-full max-w-sm"
      errors={errors}
      onFormSubmit={async (values) => {
        setDone('');
        await new Promise((resolve) => setTimeout(resolve, 900));
        const email = String(values.email);
        const taken = email.startsWith('maja@');
        setErrors(taken ? { email: 'This address already has an account. Sign in instead.' } : {});
        if (!taken) setDone(`Account created for ${email}.`);
      }}
    >
      <FormErrorSummary />
      <FieldGroup>
        <Field name="name">
          <FieldLabel>Name</FieldLabel>
          <Input required autoComplete="name" />
          <FieldError match="valueMissing">Write your name.</FieldError>
        </Field>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" required autoComplete="email" />
          {/* No `match`: it shows the server’s message as well as the browser’s. */}
          <FieldError />
        </Field>
        <Field name="password">
          <FieldLabel>Password</FieldLabel>
          <Input type="password" required minLength={10} autoComplete="new-password" />
          <FieldDescription>At least 10 characters.</FieldDescription>
          <FieldError match="valueMissing">Choose a password.</FieldError>
          <FieldError match="tooShort">Make it at least 10 characters long.</FieldError>
        </Field>
        <FormSubmit>Create account</FormSubmit>
      </FieldGroup>
      <p role="status" className="mt-3 text-sm text-success-ink empty:mt-0">
        {done}
      </p>
    </Form>
  );
}
