import { Field, FieldError } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadModes, SignaturePadToolbar, SignaturePadUndo } from '@snitt-ui/react/signature-pad';
import { useState } from 'react';

export default function InAForm() {
  const [sent, setSent] = useState('');

  return (
    <Form<{ signature: string }>
      className="grid w-full max-w-md gap-3"
      onFormSubmit={(values) => setSent(`Return approved. The signature is ${values.signature.length} characters of SVG.`)}
    >
      <Field name="signature">
        <p id="approve-signature" className="text-sm font-medium">
          Approve the return of order 1042
        </p>
        <SignaturePad required aria-labelledby="approve-signature">
          <SignaturePadArea />
          <SignaturePadToolbar>
            <SignaturePadModes />
            <SignaturePadUndo />
            <SignaturePadClear />
          </SignaturePadToolbar>
        </SignaturePad>
        <FieldError match="valueMissing">Sign, or choose Type and write your name.</FieldError>
      </Field>
      <FormSubmit className="w-fit">Approve return</FormSubmit>
      <p role="status" className="text-sm text-muted-foreground">
        {sent}
      </p>
    </Form>
  );
}
