import { Field, FieldLabel } from '@snitt-ui/react/field';
import { LocaleProvider } from '@snitt-ui/react/locale-provider';
import { TimeField } from '@snitt-ui/react/time-field';

export default function Clocks() {
  return (
    <div className="grid w-full max-w-48 gap-4">
      <Field>
        <FieldLabel>Courier, 12 hours</FieldLabel>
        <TimeField defaultValue="15:45" hourCycle={12} />
      </Field>
      <Field>
        <FieldLabel>Courier, 24 hours</FieldLabel>
        <TimeField defaultValue="15:45" hourCycle={24} />
      </Field>
      <LocaleProvider locale="sv-SE">
        <Field>
          <FieldLabel>Swedish, quarter hours</FieldLabel>
          <TimeField defaultValue="08:15" step={15} />
        </Field>
      </LocaleProvider>
    </div>
  );
}
