import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { InputOTP } from '@snitt-ui/react/input-otp';
import { useState } from 'react';

export default function InputOTPVerify() {
  const [code, setCode] = useState('');
  const wrong = code.length === 6 && code !== '482915';
  return (
    <Field invalid={wrong}>
      <FieldLabel>Confirm the refund to Noor Haddad</FieldLabel>
      <InputOTP length={6} value={code} onValueChange={setCode} />
      <FieldError match={wrong}>That code is not right. Check the latest message and try again.</FieldError>
      {code === '482915' ? (
        <p role="status" className="text-sm text-success-ink">
          Refund confirmed.
        </p>
      ) : null}
    </Field>
  );
}
