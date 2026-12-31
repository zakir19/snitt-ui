import { Field, FieldLabel } from '@snitt-ui/react/field';
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@snitt-ui/react/input-otp';

export default function InputOTPGroups() {
  return (
    <Field>
      <FieldLabel>Code from your authenticator app</FieldLabel>
      <InputOTP length={6} defaultValue="482">
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
        </InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>
          <InputOTPSlot index={3} />
          <InputOTPSlot index={4} />
          <InputOTPSlot index={5} />
        </InputOTPGroup>
      </InputOTP>
    </Field>
  );
}
