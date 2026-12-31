'use client';

import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Rating } from '@snitt-ui/react/rating';
import { useState } from 'react';

export default function RatingInForm() {
  const [sent, setSent] = useState('');
  return (
    <form
      className="grid w-full max-w-xs justify-items-start gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get('delivery')));
      }}
      onReset={() => setSent('')}
    >
      <Field name="delivery">
        <FieldLabel nativeLabel={false}>Delivery</FieldLabel>
        <Rating required />
        <FieldError match="valueMissing">Choose at least one star.</FieldError>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Send review</Button>
        <Button type="reset" variant="ghost">
          Start over
        </Button>
      </div>
      <p role="status" className="m-0 text-sm text-muted-foreground empty:hidden">
        {sent ? `Sent with ${sent} of 5` : ''}
      </p>
    </form>
  );
}
