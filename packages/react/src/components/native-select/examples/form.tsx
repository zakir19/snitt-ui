import { Form } from '@base-ui/react/form';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { NativeSelect, NativeSelectOption } from '@snitt-ui/react/native-select';

export default function NativeSelectForm() {
  return (
    <Form className="max-w-xs" onSubmit={(event) => event.preventDefault()}>
      <FieldGroup>
        <Field name="payment">
          <FieldLabel>Payment terms</FieldLabel>
          <NativeSelect required defaultValue="">
            <NativeSelectOption value="">Pick the terms</NativeSelectOption>
            <NativeSelectOption value="10">10 days</NativeSelectOption>
            <NativeSelectOption value="30">30 days</NativeSelectOption>
            <NativeSelectOption value="60">60 days</NativeSelectOption>
          </NativeSelect>
          <FieldError match="valueMissing">Pick when the invoice has to be paid.</FieldError>
        </Field>
        <Button type="submit" className="w-fit">
          Save invoice
        </Button>
      </FieldGroup>
    </Form>
  );
}
