import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { PasswordField, PasswordStrength, type PasswordScore } from '@snitt-ui/react/password-field';
import { useState } from 'react';

/** A stand-in. Use a real estimator, such as zxcvbn, in your app. */
function rate(password: string): PasswordScore {
  if (!password) return 0;
  const points = [password.length >= 8, password.length >= 14, /\d/.test(password), /[^\w\s]|\s/.test(password)];
  return Math.max(1, points.filter(Boolean).length) as PasswordScore;
}

export default function PasswordFieldStrength() {
  const [password, setPassword] = useState('fjäll2026');
  return (
    <Field className="max-w-xs">
      <FieldLabel>New password</FieldLabel>
      <PasswordField autoComplete="new-password" value={password} onValueChange={setPassword} />
      <PasswordStrength score={rate(password)} />
      <FieldDescription>Use at least 14 characters. A short sentence works well.</FieldDescription>
    </Field>
  );
}
