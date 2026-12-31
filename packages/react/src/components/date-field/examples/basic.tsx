import { DateField } from '@snitt-ui/react/date-field';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';

export default function DeliveryDate() {
  return (
    <Field className="w-full max-w-64">
      <FieldLabel>Delivery date</FieldLabel>
      <DateField defaultValue="2026-06-10" />
      <FieldDescription>When the order should reach the customer.</FieldDescription>
    </Field>
  );
}
