import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { NumberField } from '@snitt-ui/react/number-field';

export default function NumberFieldStates() {
  return (
    <FieldGroup className="max-w-60">
      <Field invalid>
        <FieldLabel>Items to return</FieldLabel>
        <NumberField defaultValue={4} />
        <FieldError match>This order has 3 items. Write 3 or less.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Items in the parcel</FieldLabel>
        <NumberField readOnly defaultValue={3} />
      </Field>
      <Field disabled>
        <FieldLabel>Gift cards</FieldLabel>
        <NumberField defaultValue={0} />
      </Field>
    </FieldGroup>
  );
}
