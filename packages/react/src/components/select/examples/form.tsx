'use client';

import { Form } from '@base-ui/react/form';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';

const reasons = [
  { value: null, label: 'No reason' },
  { value: 'size', label: 'Wrong size' },
  { value: 'damaged', label: 'Arrived damaged' },
  { value: 'changed', label: 'Changed their mind' },
];

export default function SelectForm() {
  const [saved, setSaved] = useState('');
  return (
    <Form
      className="max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(`Return saved: ${new FormData(event.currentTarget).get('reason')}`);
      }}
    >
      <FieldGroup>
        <Field name="reason">
          <FieldLabel nativeLabel={false}>
            Reason for the return
          </FieldLabel>
          <Select items={reasons} required>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {reasons.map((reason) => (
                <SelectItem key={reason.label} value={reason.value}>
                  {reason.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError match="valueMissing">Pick the reason before you save the return.</FieldError>
        </Field>
        <Button type="submit" className="w-fit">
          Save return
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {saved}
        </p>
      </FieldGroup>
    </Form>
  );
}
