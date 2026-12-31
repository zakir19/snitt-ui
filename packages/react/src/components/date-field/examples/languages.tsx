import { DateField } from '@snitt/react/date-field';
import { Field, FieldLabel } from '@snitt/react/field';
import { LocaleProvider } from '@snitt/react/locale-provider';

export default function Languages() {
  return (
    <div className="grid w-full max-w-64 gap-4">
      <LocaleProvider locale="sv-SE">
        <Field>
          <FieldLabel>Invoice date, Swedish</FieldLabel>
          <DateField defaultValue="2026-06-10" />
        </Field>
      </LocaleProvider>
      <LocaleProvider locale="en-GB">
        <Field>
          <FieldLabel>Invoice date, British</FieldLabel>
          <DateField defaultValue="2026-06-10" />
        </Field>
      </LocaleProvider>
    </div>
  );
}
