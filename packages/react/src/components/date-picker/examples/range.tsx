import { DateRangePicker } from '@snitt-ui/react/date-picker';
import { Field, FieldLabel } from '@snitt-ui/react/field';

export default function ShopHoliday() {
  return (
    <Field className="max-w-sm">
      <FieldLabel>Shop holiday</FieldLabel>
      <DateRangePicker startName="from" endName="to" defaultValue={{ start: '2026-06-22', end: '2026-07-08' }} />
    </Field>
  );
}
