import { Field, FieldLabel } from '@snitt/react/field';
import { InputOTP } from '@snitt/react/input-otp';

export default function InputOTPAlphanumeric() {
  return (
    <Field>
      <FieldLabel>Gift card code</FieldLabel>
      <InputOTP length={5} validationType="alphanumeric" normalizeValue={(value) => value.toUpperCase()} />
    </Field>
  );
}
