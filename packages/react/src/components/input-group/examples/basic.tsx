import { Field, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@snitt-ui/react/input-group';

export default function InputGroupBasic() {
  return (
    <FieldGroup className="max-w-xs">
      <Field>
        <FieldLabel>Shop address</FieldLabel>
        {/* A web address reads left to right in every language. */}
        <InputGroup dir="ltr">
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput defaultValue="nordlund" />
          <InputGroupAddon align="inline-end">
            <InputGroupText>.example</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel>Parcel weight in kilograms</FieldLabel>
        <InputGroup>
          <InputGroupInput inputMode="decimal" placeholder="0.0" />
          <InputGroupAddon align="inline-end">
            <InputGroupText>kg</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Field>
    </FieldGroup>
  );
}
