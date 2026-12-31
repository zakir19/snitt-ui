import { Button } from '@snitt-ui/react/button';
import { DatePicker } from '@snitt-ui/react/date-picker';
import { Field, FieldDescription, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form } from '@snitt-ui/react/form';
import { dayOfWeek } from '@snitt-ui/react/lib/dates';

const weekend = (day: string) => dayOfWeek(day, 'sv-SE') > 4;

export default function Pickup() {
  return (
    <Form className="grid w-full max-w-56 gap-4" onFormSubmit={() => {}}>
      <Field name="pickup">
        <FieldLabel>Pickup day</FieldLabel>
        <DatePicker
          required
          min="2026-06-15"
          max="2026-07-31"
          isDateUnavailable={weekend}
          defaultValue="2026-06-16"
        />
        <FieldDescription>Weekdays from June 15 to July 31.</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit">Book pickup</Button>
    </Form>
  );
}
