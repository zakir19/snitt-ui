import { Field, FieldDescription, FieldLabel } from '@snitt/react/field';
import { NumberField } from '@snitt/react/number-field';

export default function NumberFieldBasic() {
  return (
    <Field>
      <FieldLabel>Quantity</FieldLabel>
      <NumberField defaultValue={2} min={1} max={20} />
      <FieldDescription>Up to 20 per order.</FieldDescription>
    </Field>
  );
}
