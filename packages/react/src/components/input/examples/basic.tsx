import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

export default function InputBasic() {
  return (
    <Field className="max-w-sm">
      <FieldLabel>Work email</FieldLabel>
      <Input type="email" name="email" autoComplete="email" placeholder="maja@nordlund.example" />
      <FieldDescription>We send receipts and shipping updates here.</FieldDescription>
    </Field>
  );
}
