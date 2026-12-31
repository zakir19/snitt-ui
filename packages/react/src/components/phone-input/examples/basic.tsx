import { Field, FieldDescription, FieldLabel } from '@snitt/react/field';
import { PhoneInput } from '@snitt/react/phone-input';

export default function PhoneInputBasic() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Phone number</FieldLabel>
      <PhoneInput name="phone" defaultCountry="SE" preferredCountries={['SE', 'NO', 'DK', 'FI']} />
      <FieldDescription>The courier sends a message before delivery.</FieldDescription>
    </Field>
  );
}
