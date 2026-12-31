import { Field, FieldLabel } from '@snitt-ui/react/field';
import { RadioGroup, RadioGroupItem } from '@snitt-ui/react/radio-group';

export default function RadioGroupStates() {
  return (
    <div className="grid max-w-sm gap-6">
      <RadioGroup aria-label="Warehouse" defaultValue="malmo">
        <Field orientation="inline">
          <RadioGroupItem value="malmo" />
          <FieldLabel>Malmö</FieldLabel>
        </Field>
        <Field orientation="inline" disabled>
          <RadioGroupItem value="kiruna" />
          <FieldLabel>Kiruna, closed for stocktaking</FieldLabel>
        </Field>
      </RadioGroup>
      <RadioGroup aria-label="Currency" defaultValue="sek" disabled>
        <Field orientation="inline" disabled>
          <RadioGroupItem value="sek" />
          <FieldLabel>Swedish kronor</FieldLabel>
        </Field>
        <Field orientation="inline" disabled>
          <RadioGroupItem value="eur" />
          <FieldLabel>Euro</FieldLabel>
        </Field>
      </RadioGroup>
    </div>
  );
}
