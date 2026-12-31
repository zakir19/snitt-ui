import { Button } from '@snitt-ui/react/button';
import { DateField } from '@snitt-ui/react/date-field';
import { Field, FieldDescription, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { useState } from 'react';

export default function PickupForm() {
  const [sent, setSent] = useState<string>();
  return (
    <form
      className="grid w-full max-w-64 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get('pickup')));
      }}
    >
      <Field name="pickup" validationMode="onBlur">
        <FieldLabel>Pickup date</FieldLabel>
        <DateField
          required
          min="2026-06-01"
          max="2026-08-31"
          isDateUnavailable={(day) => day === '2026-06-19'}
        />
        <FieldDescription>Between June and August. Closed on 19 June.</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit">Book pickup</Button>
      <p role="status" className="text-sm text-muted-foreground">
        {sent ? `Booked for ${sent}.` : ''}
      </p>
    </form>
  );
}
