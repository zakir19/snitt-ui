import { DateField } from '@snitt/react/date-field';
import { Field, FieldDescription, FieldLabel } from '@snitt/react/field';
import { useState } from 'react';

export default function PublishAt() {
  const [value, setValue] = useState<string | null>('2026-06-10T09:00');
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Publish the summer catalogue</FieldLabel>
      <DateField granularity="minute" value={value} onValueChange={setValue} />
      <FieldDescription>{value ? `Saved as ${value}` : 'Fill in every part.'}</FieldDescription>
    </Field>
  );
}
