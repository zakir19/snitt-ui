import { Field, FieldLabel } from '@snitt-ui/react/field';
import { InputOTP } from '@snitt-ui/react/input-otp';

export default function InputOTPAlphanumeric() {
  return (
    <Field>
      <FieldLabel>Gift card code</FieldLabel>
      <InputOTP length={5} validationType="alphanumeric" normalizeValue={(value) => value.toUpperCase()} />
    </Field>
  );
}
