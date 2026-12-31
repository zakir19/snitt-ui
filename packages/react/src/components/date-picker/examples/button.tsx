import { DatePickerButton, DateRangePickerButton } from '@snitt-ui/react/date-picker';
import { Field, FieldLabel } from '@snitt-ui/react/field';

export default function InvoiceDates() {
  return (
    <div className="grid w-full max-w-64 gap-4">
      <Field>
        <FieldLabel>Invoice date</FieldLabel>
        <DatePickerButton defaultMonth="2026-06-01" />
      </Field>
      <Field>
        <FieldLabel>Rental period</FieldLabel>
        <DateRangePickerButton defaultValue={{ start: '2026-06-29', end: '2026-07-12' }} />
      </Field>
    </div>
  );
}
