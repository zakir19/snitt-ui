'use client';

import { Form } from '@base-ui/react/form';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { PhoneInput, formatPhoneNumber } from '@snitt-ui/react/phone-input';
import { useState } from 'react';

export default function PhoneInputForm() {
  const [saved, setSaved] = useState('');
  return (
    <Form
      className="grid w-full max-w-72 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(String(new FormData(event.currentTarget).get('phone')));
      }}
    >
      <Field>
        <FieldLabel>Mobile number</FieldLabel>
        <PhoneInput name="phone" defaultCountry="SE" autoComplete="tel" required />
        <FieldError match="valueMissing">Enter a number we can reach you on.</FieldError>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Save number</Button>
        <Button type="reset" variant="ghost">
          Clear
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {saved ? `Saved ${formatPhoneNumber(saved)}` : ''}
      </p>
    </Form>
  );
}
