import { Field, FieldLabel } from '@snitt-ui/react/field';
import { InputOTP } from '@snitt-ui/react/input-otp';

export default function InputOTPMasked() {
  return (
    <Field>
      <FieldLabel>Till PIN</FieldLabel>
      <InputOTP length={4} mask defaultValue="73" />
    </Field>
  );
}
