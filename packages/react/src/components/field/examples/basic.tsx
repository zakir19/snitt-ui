import { Field, FieldDescription, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

export default function FieldBasic() {
  return (
    <FieldGroup className="max-w-sm">
      <Field>
        <FieldLabel>Company name</FieldLabel>
        <Input name="company" autoComplete="organization" />
      </Field>
      <Field>
        <FieldLabel optional>Purchase order</FieldLabel>
        <Input name="po" />
        <FieldDescription>Printed on the invoice, if your finance team needs it.</FieldDescription>
      </Field>
    </FieldGroup>
  );
}
