'use client';

import { Button } from '@snitt-ui/react/button';
import { Editable, EditableActions, EditableArea, EditableError, EditableInput, EditablePreview, EditableTrigger } from '@snitt-ui/react/editable';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { useState } from 'react';

export default function EditableInForm() {
  const [sent, setSent] = useState('');
  return (
    <form
      className="grid w-full max-w-sm gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get('email')));
      }}
    >
      <Field name="email">
        <FieldLabel>Invoice email</FieldLabel>
        <Editable defaultValue="aksel.berg@nordlund.example">
          <EditableArea>
            <EditablePreview />
            <EditableInput type="email" required />
          </EditableArea>
          <EditableTrigger />
          <EditableActions />
          <EditableError />
        </Editable>
      </Field>
      <Button type="submit" className="justify-self-start">
        Send invoice
      </Button>
      <p role="status" className="m-0 text-sm text-muted-foreground empty:hidden">
        {sent ? `Invoice sent to ${sent}` : ''}
      </p>
    </form>
  );
}
