import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@snitt-ui/react/field';
import { RadioGroup, RadioGroupItem } from '@snitt-ui/react/radio-group';

export default function RadioGroupDescriptions() {
  return (
    <FieldSet className="max-w-sm" render={<RadioGroup name="refund" defaultValue="card" />}>
      <FieldLegend>Refund to</FieldLegend>
      <Field orientation="inline">
        <RadioGroupItem value="card" />
        <FieldLabel>The card you paid with</FieldLabel>
        <FieldDescription>Arrives in three to five working days.</FieldDescription>
      </Field>
      <Field orientation="inline">
        <RadioGroupItem value="credit" />
        <FieldLabel>Store credit</FieldLabel>
        <FieldDescription>Ready at once and never expires.</FieldDescription>
      </Field>
    </FieldSet>
  );
}
