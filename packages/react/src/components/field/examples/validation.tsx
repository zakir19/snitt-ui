import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { useState } from 'react';

export default function FieldValidation() {
  const [sent, setSent] = useState('');
  return (
    <Form className="w-full max-w-sm" onFormSubmit={(values) => setSent(`Invite sent to ${String(values.email)}.`)}>
      <FieldGroup>
        <Field name="email">
          <FieldLabel>Work email</FieldLabel>
          <Input type="email" required autoComplete="email" />
          <FieldError match="valueMissing">Write the address you sign in with.</FieldError>
          <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
        </Field>
        <FormSubmit className="w-fit">Send invite</FormSubmit>
      </FieldGroup>
      <p role="status" className="mt-3 text-sm text-success-ink empty:mt-0">
        {sent}
      </p>
    </Form>
  );
}
