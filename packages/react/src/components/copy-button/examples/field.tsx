import { CopyField } from '@snitt-ui/react/copy-button';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';

export default function CopyFieldExample() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Tracking link</FieldLabel>
      <CopyField value="https://nordlund.example/track/NL-2026-1042-4f9c81aa2b7e" />
      <FieldDescription>Send this to the customer.</FieldDescription>
    </Field>
  );
}
