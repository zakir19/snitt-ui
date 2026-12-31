import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { PasswordField } from '@snitt-ui/react/password-field';

export default function PasswordFieldStates() {
  return (
    <FieldGroup className="max-w-xs">
      <Field>
        <FieldLabel>Small</FieldLabel>
        <PasswordField size="sm" defaultValue="vinterjacka" />
      </Field>
      <Field>
        <FieldLabel>Large and shown</FieldLabel>
        <PasswordField size="lg" defaultRevealed defaultValue="vinterjacka" />
      </Field>
      <Field invalid>
        <FieldLabel>Current password</FieldLabel>
        <PasswordField defaultValue="sommar" />
        <FieldError match>That is not the password for this account. Try again.</FieldError>
      </Field>
      <Field disabled>
        <FieldLabel>API secret</FieldLabel>
        <PasswordField defaultValue="not-shared" />
      </Field>
    </FieldGroup>
  );
}
