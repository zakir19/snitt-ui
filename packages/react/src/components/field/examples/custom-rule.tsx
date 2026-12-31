import { Field, FieldDescription, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

const TAKEN = ['nordlund', 'fjall', 'skog'];

function checkAddress(value: unknown) {
  const name = String(value).trim().toLowerCase();
  if (name && !/^[a-z0-9-]+$/.test(name)) return 'Use only letters, numbers and hyphens.';
  if (TAKEN.includes(name)) return `“${name}” is taken. Try adding your city.`;
  return null;
}

export default function FieldCustomRule() {
  return (
    <Field className="max-w-sm" validationMode="onChange" validate={checkAddress}>
      <FieldLabel>Shop address</FieldLabel>
      <Input defaultValue="nordlund" spellCheck={false} />
      <FieldDescription>Your shop opens at this name, followed by .example.</FieldDescription>
      <FieldError />
    </Field>
  );
}
