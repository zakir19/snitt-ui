import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { useActionState } from 'react';

interface State {
  errors: FormErrors;
  saved: string;
}

// In a real app this is a server function.
async function saveAddress(_previous: State, data: FormData): Promise<State> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  const postcode = String(data.get('postcode')).replace(/\s/g, '');
  if (!/^\d{5}$/.test(postcode)) {
    return { errors: { postcode: 'Swedish postcodes have five digits, such as 211 20.' }, saved: '' };
  }
  return { errors: {}, saved: `Saved. Parcels go to ${data.get('street')}, ${data.get('city')}.` };
}

export default function FormAddress() {
  const [state, action, pending] = useActionState(saveAddress, { errors: {}, saved: '' });
  return (
    <Form className="w-full max-w-sm" action={action} errors={state.errors} pending={pending}>
      <FieldGroup>
        <FieldSet>
          <FieldLegend>Delivery address</FieldLegend>
          <Field name="street">
            <FieldLabel>Street</FieldLabel>
            <Input required autoComplete="street-address" defaultValue="Södergatan 12" />
            <FieldError />
          </Field>
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-3">
            <Field name="postcode">
              <FieldLabel>Postcode</FieldLabel>
              <Input required inputMode="numeric" autoComplete="postal-code" defaultValue="2112" />
              <FieldError />
            </Field>
            <Field name="city">
              <FieldLabel>City</FieldLabel>
              <Input required autoComplete="address-level2" defaultValue="Malmö" />
              <FieldError />
            </Field>
          </div>
        </FieldSet>
        <FormSubmit className="w-fit">Save address</FormSubmit>
      </FieldGroup>
      <p role="status" className="mt-3 text-sm text-success-ink empty:mt-0">
        {state.saved}
      </p>
    </Form>
  );
}
