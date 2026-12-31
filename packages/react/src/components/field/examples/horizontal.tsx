import { Field, FieldDescription, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

export default function FieldHorizontal() {
  return (
    <FieldGroup className="max-w-xl">
      <Field orientation="horizontal">
        <FieldLabel>Shop name</FieldLabel>
        <FieldDescription>Shown at checkout and in emails.</FieldDescription>
        <Input defaultValue="Nordlund & Co" className="@sm/fields:w-56" />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel>Low stock warning</FieldLabel>
        <FieldDescription>We email you when fewer than this are left.</FieldDescription>
        <Input inputMode="numeric" defaultValue="12" className="@sm/fields:w-24" />
      </Field>
    </FieldGroup>
  );
}
