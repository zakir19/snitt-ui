import { Button } from '@snitt/react/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt/react/field';
import { Input } from '@snitt/react/input';
import { PasswordField } from '@snitt/react/password-field';

export default function PasswordFieldBasic() {
  return (
    <form className="max-w-xs" onSubmit={(event) => event.preventDefault()}>
      <FieldGroup>
        <Field name="email">
          <FieldLabel>Work email</FieldLabel>
          <Input type="email" autoComplete="username" defaultValue="maja@nordlund.example" />
        </Field>
        <Field name="password">
          <FieldLabel>Password</FieldLabel>
          <PasswordField required />
          <FieldError match="valueMissing">Write your password.</FieldError>
        </Field>
        <Button type="submit">Sign in</Button>
      </FieldGroup>
    </form>
  );
}
