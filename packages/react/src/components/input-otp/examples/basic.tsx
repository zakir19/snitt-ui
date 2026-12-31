import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { InputOTP } from '@snitt-ui/react/input-otp';

export default function InputOTPBasic() {
  return (
    <Field>
      <FieldLabel>Verification code</FieldLabel>
      <InputOTP length={6} />
      <FieldDescription>We sent six digits to your phone.</FieldDescription>
    </Field>
  );
}
