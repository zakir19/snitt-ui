import { Field, FieldLabel } from '@snitt-ui/react/field';
import { TimeField, TimePicker } from '@snitt-ui/react/time-field';

export default function States() {
  return (
    <div className="grid w-full max-w-48 gap-4">
      <Field>
        <FieldLabel>Empty, small</FieldLabel>
        <TimePicker size="sm" />
      </Field>
      <Field>
        <FieldLabel>Last delivery</FieldLabel>
        <TimeField readOnly defaultValue="12:05" />
      </Field>
      <Field disabled>
        <FieldLabel>Lunch cover</FieldLabel>
        <TimePicker defaultValue="12:00" />
      </Field>
      <Field invalid>
        <FieldLabel>Closing, large</FieldLabel>
        <TimePicker size="lg" defaultValue="23:00" />
      </Field>
    </div>
  );
}
