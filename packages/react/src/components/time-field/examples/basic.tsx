import { Field, FieldDescription, FieldLabel } from '@snitt/react/field';
import { TimeField } from '@snitt/react/time-field';

export default function OpeningTime() {
  return (
    <Field className="w-full max-w-48">
      <FieldLabel>The shop opens at</FieldLabel>
      <TimeField defaultValue="10:00" />
      <FieldDescription>Weekdays, local time.</FieldDescription>
    </Field>
  );
}
