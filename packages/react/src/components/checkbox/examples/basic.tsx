import { Checkbox } from '@snitt/react/checkbox';
import { Field, FieldDescription, FieldLabel } from '@snitt/react/field';

export default function CheckboxBasic() {
  return (
    <Field orientation="inline" className="max-w-sm">
      <Checkbox name="newsletter" defaultChecked />
      <FieldLabel>Send me the newsletter</FieldLabel>
      <FieldDescription>One email a month about new outdoor clothes.</FieldDescription>
    </Field>
  );
}
