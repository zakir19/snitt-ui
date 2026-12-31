import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@snitt-ui/react/input-group';

export default function InputGroupStates() {
  return (
    <FieldGroup className="max-w-xs">
      <Field>
        <FieldLabel>Small</FieldLabel>
        <InputGroup size="sm">
          <InputGroupAddon>
            <InputGroupText>SEK</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput defaultValue="495" />
        </InputGroup>
      </Field>
      <Field invalid>
        <FieldLabel>Large</FieldLabel>
        <InputGroup size="lg">
          <InputGroupAddon>
            <InputGroupText>SEK</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput defaultValue="-20" />
        </InputGroup>
        <FieldError match>Write an amount of 0 or more.</FieldError>
      </Field>
      <Field disabled>
        <FieldLabel>Invoice number</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>INV-</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput defaultValue="2041" />
        </InputGroup>
      </Field>
    </FieldGroup>
  );
}
