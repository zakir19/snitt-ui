import { DatePicker } from '@snitt-ui/react/date-picker';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';

export default function DeliveryDay() {
  return (
    <Field className="max-w-56">
      <FieldLabel>Delivery day</FieldLabel>
      <DatePicker name="delivery" defaultValue="2026-06-18" />
      <FieldDescription>Type it or pick it from the calendar.</FieldDescription>
    </Field>
  );
}
