import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

export default function InputStates() {
  return (
    <div className="grid max-w-sm gap-5">
      <Field invalid>
        <FieldLabel>Organisation number</FieldLabel>
        <Input defaultValue="556677" />
        <FieldError match>Write all ten digits, for example 556677-8899.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Customer ID</FieldLabel>
        <Input readOnly defaultValue="NL-20418" />
      </Field>
      <Field disabled>
        <FieldLabel>Discount code</FieldLabel>
        <Input placeholder="Not available on this plan" />
      </Field>
    </div>
  );
}
