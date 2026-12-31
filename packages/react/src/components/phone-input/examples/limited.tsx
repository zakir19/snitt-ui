import { Field, FieldLabel } from '@snitt-ui/react/field';
import { PhoneInput } from '@snitt-ui/react/phone-input';

export default function PhoneInputLimited() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Phone at the delivery address</FieldLabel>
      <PhoneInput defaultCountry="DK" countries={['SE', 'NO', 'DK', 'FI', 'IS']} preferredCountries={['DK']} />
    </Field>
  );
}
