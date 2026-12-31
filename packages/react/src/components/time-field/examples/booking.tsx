import { Field, FieldDescription, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { TimePicker } from '@snitt-ui/react/time-field';
import { useState } from 'react';

const booked = ['11:00', '11:30', '14:00'];

export default function FittingTime() {
  const [time, setTime] = useState<string | null>(null);
  return (
    <Field name="fitting" className="w-full max-w-56">
      <FieldLabel>Boot fitting with Noor</FieldLabel>
      <TimePicker
        value={time}
        onValueChange={setTime}
        step={30}
        min="10:00"
        max="17:30"
        isTimeUnavailable={(option) => booked.includes(option)}
      />
      <FieldDescription>{time ? `Saved as ${time}` : 'Every half hour, 10:00 to 17:30.'}</FieldDescription>
      <FieldError />
    </Field>
  );
}
