'use client';

import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { NativeSelect, NativeSelectOption } from '@snitt-ui/react/native-select';
import { PhoneInput } from '@snitt-ui/react/phone-input';

export const COUNTRIES = { SE: 'Sweden', NO: 'Norway', DK: 'Denmark', FI: 'Finland' };

export const EMPTY_ADDRESS = { email: '', name: '', street: '', postcode: '', city: '', country: 'SE', phone: '' };

export type Address = typeof EMPTY_ADDRESS;

/** Stands in for the address book of someone who has shopped here before. */
const SAVED_ADDRESS: Address = {
  email: 'kim.berg@post.example',
  name: 'Kim Berg',
  street: 'Ringvägen 12',
  postcode: '118 26',
  city: 'Stockholm',
  country: 'SE',
  phone: '+46701234567',
};

export interface AddressFormProps {
  address: Address;
  onAddressChange: (address: Address) => void;
  /** What the button that sends it says. */
  submitLabel: string;
  onDone: () => void;
}

/** Where the parcel goes and how to reach the person. */
export function AddressForm({ address, onAddressChange, submitLabel, onDone }: AddressFormProps) {
  const change = (key: keyof Address) => (value: string) => onAddressChange({ ...address, [key]: value });

  return (
    <Form onFormSubmit={onDone}>
      <FieldGroup>
        <Button
          type="button"
          variant="soft"
          size="sm"
          className="justify-self-start"
          onClick={() => onAddressChange(SAVED_ADDRESS)}
        >
          Use my saved address
        </Button>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" autoComplete="email" required value={address.email} onValueChange={change('email')} />
          <FieldError match="valueMissing">Write an email address for the receipt.</FieldError>
          <FieldError match="typeMismatch">Add the part after @, for example post.example.</FieldError>
        </Field>
        <Field name="name">
          <FieldLabel>Full name</FieldLabel>
          <Input autoComplete="name" required value={address.name} onValueChange={change('name')} />
          <FieldError match="valueMissing">Write the name on the door.</FieldError>
        </Field>
        <Field name="street">
          <FieldLabel>Street address</FieldLabel>
          <Input autoComplete="street-address" required value={address.street} onValueChange={change('street')} />
          <FieldError match="valueMissing">Write the street and number.</FieldError>
        </Field>
        <div className="grid items-start gap-5 @sm/fields:grid-cols-[11rem_minmax(0,1fr)]">
          <Field name="postcode">
            <FieldLabel>Postcode</FieldLabel>
            <Input
              autoComplete="postal-code"
              inputMode="numeric"
              required
              pattern="[0-9]{3} ?[0-9]{2}|[0-9]{4}"
              value={address.postcode}
              onValueChange={change('postcode')}
            />
            <FieldError match="valueMissing">Write the postcode.</FieldError>
            <FieldError match="patternMismatch">Use 4 or 5 digits.</FieldError>
          </Field>
          <Field name="city">
            <FieldLabel>City</FieldLabel>
            <Input autoComplete="address-level2" required value={address.city} onValueChange={change('city')} />
            <FieldError match="valueMissing">Write the city.</FieldError>
          </Field>
        </div>
        <div className="grid items-start gap-5 @md/fields:grid-cols-2">
          <Field name="country">
            <FieldLabel>Country</FieldLabel>
            <NativeSelect autoComplete="country" value={address.country} onChange={(event) => change('country')(event.target.value)}>
              {Object.entries(COUNTRIES).map(([code, name]) => (
                <NativeSelectOption key={code} value={code}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field name="phone">
            <FieldLabel>Mobile number</FieldLabel>
            <PhoneInput
              defaultCountry="SE"
              preferredCountries={['SE', 'NO', 'DK', 'FI']}
              autoComplete="tel"
              required
              value={address.phone}
              onValueChange={change('phone')}
            />
            <FieldError match="valueMissing">The courier needs a number to reach you.</FieldError>
          </Field>
        </div>
        <FormSubmit size="lg" className="w-full sm:w-auto sm:justify-self-end">
          {submitLabel}
        </FormSubmit>
      </FieldGroup>
    </Form>
  );
}
