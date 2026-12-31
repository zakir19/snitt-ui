'use client';

import { Button } from '@snitt-ui/react/button';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form } from '@base-ui/react/form';
import { useState } from 'react';

export default function CheckboxForm() {
  const [placed, setPlaced] = useState(false);
  return (
    <Form
      className="grid max-w-sm justify-items-start gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setPlaced(true);
      }}
    >
      <Field name="terms" orientation="inline">
        <Checkbox required />
        <FieldLabel>I accept the terms of sale</FieldLabel>
        <FieldError match="valueMissing">Tick the box to place your order.</FieldError>
      </Field>
      <Button type="submit">Place order</Button>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {placed ? 'Order placed.' : ''}
      </p>
    </Form>
  );
}
