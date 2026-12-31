'use client';

import { Button } from '@snitt-ui/react/button';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { FileUploader } from '@snitt-ui/react/file-upload';
import { useState } from 'react';

export default function FileUploadInForm() {
  const [sent, setSent] = useState('');
  return (
    <form
      className="grid w-full max-w-sm gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const file = new FormData(event.currentTarget).get('receipt') as File;
        setSent(file.name);
      }}
    >
      <Field name="receipt">
        <FieldLabel>Receipt</FieldLabel>
        <FileUploader required accept=".pdf,image/*" hint="One PDF or photo" />
      </Field>
      <Button type="submit">Save expense</Button>
      <p role="status" className="m-0 text-sm text-muted-foreground empty:hidden">
        {sent ? `Saved with ${sent}` : ''}
      </p>
    </form>
  );
}
