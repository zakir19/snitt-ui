import { Field, FieldLabel } from '@snitt/react/field';
import { InputOTP } from '@snitt/react/input-otp';

export default function InputOTPMasked() {
  return (
    <Field>
      <FieldLabel>Till PIN</FieldLabel>
      <InputOTP length={4} mask defaultValue="73" />
    </Field>
  );
}
