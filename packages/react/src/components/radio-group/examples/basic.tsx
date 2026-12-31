import { Field, FieldLabel, FieldLegend, FieldSet } from '@snitt-ui/react/field';
import { RadioGroup, RadioGroupItem } from '@snitt-ui/react/radio-group';

export default function RadioGroupBasic() {
  return (
    <FieldSet className="max-w-sm" render={<RadioGroup name="size" defaultValue="m" />}>
      <FieldLegend>Jacket size</FieldLegend>
      <Field orientation="inline">
        <RadioGroupItem value="s" />
        <FieldLabel>Small</FieldLabel>
      </Field>
      <Field orientation="inline">
        <RadioGroupItem value="m" />
        <FieldLabel>Medium</FieldLabel>
      </Field>
      <Field orientation="inline">
        <RadioGroupItem value="l" />
        <FieldLabel>Large</FieldLabel>
      </Field>
    </FieldSet>
  );
}
