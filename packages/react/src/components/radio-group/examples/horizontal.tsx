import { Field, FieldLabel } from '@snitt/react/field';
import { RadioGroup, RadioGroupItem } from '@snitt/react/radio-group';

export default function RadioGroupHorizontal() {
  return (
    <RadioGroup aria-label="Export as" orientation="horizontal" defaultValue="csv">
      <Field orientation="inline">
        <RadioGroupItem value="csv" />
        <FieldLabel>CSV</FieldLabel>
      </Field>
      <Field orientation="inline">
        <RadioGroupItem value="xlsx" />
        <FieldLabel>Excel</FieldLabel>
      </Field>
      <Field orientation="inline">
        <RadioGroupItem value="pdf" />
        <FieldLabel>PDF</FieldLabel>
      </Field>
    </RadioGroup>
  );
}
