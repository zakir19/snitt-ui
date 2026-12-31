'use client';

import { Field, FieldLabel } from '@snitt-ui/react/field';
import { PhoneInput } from '@snitt-ui/react/phone-input';
import { useState } from 'react';

export default function PhoneInputValue() {
  const [phone, setPhone] = useState('+4791234567');
  return (
    <div className="grid w-full max-w-72 gap-2">
      <Field>
        <FieldLabel>Customer’s phone number</FieldLabel>
        <PhoneInput value={phone} onValueChange={setPhone} />
      </Field>
      <p className="text-sm text-muted-foreground">
        Saved as <output className="text-foreground tabular-nums">{phone || 'nothing yet'}</output>
      </p>
    </div>
  );
}
