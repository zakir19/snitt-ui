import { CopyField } from '@snitt-ui/react/copy-button';
import { Field, FieldLabel } from '@snitt-ui/react/field';

export default function CopyFieldSecret() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Shop API key</FieldLabel>
      <CopyField secret value="example-key-nordlund-7f3a91c4" />
    </Field>
  );
}
