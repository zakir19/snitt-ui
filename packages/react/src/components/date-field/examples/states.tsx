import { DateField } from '@snitt/react/date-field';
import { Field, FieldLabel } from '@snitt/react/field';

export default function States() {
  return (
    <div className="grid w-full max-w-64 gap-4">
      <Field>
        <FieldLabel>Empty, small</FieldLabel>
        <DateField size="sm" />
      </Field>
      <Field>
        <FieldLabel>Order placed</FieldLabel>
        <DateField readOnly defaultValue="2026-05-28" />
      </Field>
      <Field disabled>
        <FieldLabel>Return by</FieldLabel>
        <DateField defaultValue="2026-07-10" />
      </Field>
      <Field invalid>
        <FieldLabel>Due date, large</FieldLabel>
        <DateField size="lg" defaultValue="2026-04-01" />
      </Field>
    </div>
  );
}
