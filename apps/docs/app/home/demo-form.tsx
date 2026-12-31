import { useState } from 'react';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';

const TAKEN = 'This address already has an account. Sign in instead.';

/** Shown as somebody finds it: one mistake in, and what to do about it. */
export function FormDemo() {
  const [errors, setErrors] = useState<FormErrors>({ email: TAKEN });
  const [done, setDone] = useState('');
  return (
    <Form
      className="w-full"
      errors={errors}
      onFormSubmit={async (values) => {
        setDone('');
        await new Promise((resolve) => setTimeout(resolve, 700));
        const email = String(values.email);
        const isTaken = email.startsWith('maja@');
        setErrors(isTaken ? { email: TAKEN } : {});
        if (!isTaken) setDone(`Account created for ${email}.`);
      }}
    >
      <FieldGroup>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" required defaultValue="maja@nordlund.example" autoComplete="off" />
          <FieldError />
        </Field>
        <Field name="password">
          <FieldLabel>Password</FieldLabel>
          <Input type="password" required minLength={10} autoComplete="new-password" />
          <FieldDescription>At least 10 characters.</FieldDescription>
          <FieldError match="valueMissing">Choose a password.</FieldError>
          <FieldError match="tooShort">Make it at least 10 characters long.</FieldError>
        </Field>
        <Field name="news" orientation="inline">
          <Checkbox />
          <FieldLabel>Tell me when repairs are free</FieldLabel>
        </Field>
        <FormSubmit>Create account</FormSubmit>
      </FieldGroup>
      <p role="status" className="mt-3 text-sm text-success-ink empty:mt-0">
        {done}
      </p>
    </Form>
  );
}
